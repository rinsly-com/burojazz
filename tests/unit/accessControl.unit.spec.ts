import { describe, expect, it } from 'vitest'

import type { User } from '@/payload-types'
import { Aanmeldingen } from '../../src/collections/Aanmeldingen'
import { Comments } from '../../src/collections/Comments'
import { Pages } from '../../src/collections/Pages'

type Role = 'admin' | 'reviewer' | 'author'

const user = (id: number, ...roles: Role[]) => ({ id, roles }) as unknown as User
const args = (u: User | null) => ({ req: { user: u } }) as never

const call = (fn: unknown, u: User | null) => (fn as (a: never) => unknown)(args(u))

const fieldAccess = (name: string) => {
  const field = Comments.fields.find((f) => 'name' in f && f.name === name) as {
    access?: { update?: (a: never) => unknown }
  }
  return field.access?.update?.(args(user(1, 'admin')))
}

describe('Pages read access', () => {
  it('limits anonymous readers to published docs, so ?draft=true leaks nothing', () => {
    expect(call(Pages.access?.read, null)).toEqual({ _status: { equals: 'published' } })
  })

  it.each<Role>(['author', 'reviewer', 'admin'])('lets a signed-in %s read drafts', (role) => {
    expect(call(Pages.access?.read, user(1, role))).toBe(true)
  })
})

describe('Aanmeldingen access', () => {
  it.each(['read', 'update'] as const)('blocks anonymous and author %s', (op) => {
    expect(call(Aanmeldingen.access?.[op], null)).toBe(false)
    expect(call(Aanmeldingen.access?.[op], user(1, 'author'))).toBe(false)
  })

  it.each(['read', 'update'] as const)('allows reviewer and admin %s', (op) => {
    expect(call(Aanmeldingen.access?.[op], user(1, 'reviewer'))).toBe(true)
    expect(call(Aanmeldingen.access?.[op], user(1, 'admin'))).toBe(true)
  })

  it('keeps REST create and delete admin-only', () => {
    for (const op of ['create', 'delete'] as const) {
      expect(call(Aanmeldingen.access?.[op], user(1, 'reviewer'))).toBe(false)
      expect(call(Aanmeldingen.access?.[op], user(1, 'admin'))).toBe(true)
    }
  })
})

describe('Comments update access', () => {
  it('restricts an author to their own comments', () => {
    expect(call(Comments.access?.update, user(7, 'author'))).toEqual({ author: { equals: 7 } })
  })

  it('blocks anonymous updates', () => {
    expect(call(Comments.access?.update, null)).toBe(false)
  })

  it.each<Role>(['reviewer', 'admin'])('lets a %s update any comment', (role) => {
    expect(call(Comments.access?.update, user(1, role))).toBe(true)
  })

  it.each(['author', 'versionId'])('makes %s immutable through the API, even for admins', (name) => {
    expect(fieldAccess(name)).toBe(false)
  })

  const hook = Comments.hooks!.beforeChange![0] as (a: unknown) => Record<string, unknown>

  it('stamps the creator as author on create', () => {
    const data = hook({ data: { author: 99 }, operation: 'create', req: { user: user(7, 'author') } })
    expect(data.author).toBe(7)
  })

  it('restores author and versionId on update when a caller tampers with them', () => {
    const data = hook({
      data: { body: 'edit', author: 99, versionId: 'forged' },
      operation: 'update',
      originalDoc: { author: 7, versionId: 'v1' },
      req: { user: user(7, 'author') },
    })
    expect(data).toMatchObject({ body: 'edit', author: 7, versionId: 'v1' })
  })
})
