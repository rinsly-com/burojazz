import type { GlobalConfig } from 'payload'

import { authenticated } from '../access/roles'
import { navLinkFields } from '../fields/link'
import { validateSafeUrl } from '../lib/safeUrl'

/**
 * Footer — tagline, contact details, menu/info link lists, and copyright.
 * Link lists use the same `navLinkFields` as the Header global, so footer
 * links can reference Pages documents (and a section on them) instead of
 * hand-typed URLs. Publicly readable so the static frontend can fetch it
 * over HTTP.
 */
export const Footer: GlobalConfig = {
  slug: 'footer',
  access: {
    read: () => true,
    // Any signed-in staff can edit site chrome (matches the collections). Public
    // read is required so the static frontend can fetch it over HTTP.
    update: authenticated,
  },
  fields: [
    {
      name: 'logo',
      label: 'Logo',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: {
          en: 'Logo shown in the footer.',
          nl: 'Logo in de footer.',
        },
      },
    },
    {
      name: 'certificates',
      label: { en: 'Certificates', nl: 'Certificaten' },
      type: 'array',
      labels: {
        singular: { en: 'Certificate', nl: 'Certificaat' },
        plural: { en: 'Certificates', nl: 'Certificaten' },
      },
      admin: {
        description: {
          en: 'Certification or quality-mark logos shown in the footer.',
          nl: 'Certificaat- of keurmerklogo’s in de footer.',
        },
      },
      fields: [
        {
          name: 'image',
          label: { en: 'Logo', nl: 'Logo' },
          type: 'upload',
          relationTo: 'media',
          required: true,
        },
      ],
    },
    {
      name: 'tagline',
      label: { en: 'Tagline', nl: 'Slogan' },
      type: 'textarea',
      admin: {
        description: {
          en: 'Short line of text shown next to the footer logo.',
          nl: 'Korte tekstregel naast het footerlogo.',
        },
      },
    },
    { name: 'email', label: { en: 'Email', nl: 'E-mail' }, type: 'text' },
    { name: 'phone', label: { en: 'Phone', nl: 'Telefoon' }, type: 'text' },
    { name: 'address', label: { en: 'Address', nl: 'Adres' }, type: 'text' },
    {
      name: 'menuItems',
      label: { en: 'Menu items', nl: 'Menu-items' },
      type: 'array',
      labels: {
        singular: { en: 'Menu item', nl: 'Menu-item' },
        plural: { en: 'Menu items', nl: 'Menu-items' },
      },
      admin: {
        description: {
          en: 'Main navigation links in the footer (first column).',
          nl: 'Belangrijkste navigatielinks in de footer (eerste kolom).',
        },
      },
      fields: navLinkFields(),
    },
    {
      name: 'infoLinks',
      label: { en: 'Info links', nl: 'Info-links' },
      type: 'array',
      labels: {
        singular: { en: 'Info link', nl: 'Info-link' },
        plural: { en: 'Info links', nl: 'Info-links' },
      },
      admin: {
        description: {
          en: 'Secondary links such as privacy statement and terms (second column). Leave the destination empty for plain text entries (e.g. a Chamber of Commerce number).',
          nl: 'Secundaire links zoals privacyverklaring en voorwaarden (tweede kolom). Laat de bestemming leeg voor regels zonder link (bijvoorbeeld een KvK-nummer).',
        },
      },
      fields: navLinkFields(),
    },
    {
      name: 'socials',
      label: { en: 'Social links', nl: 'Social media' },
      type: 'array',
      labels: {
        singular: { en: 'Social link', nl: 'Social-link' },
        plural: { en: 'Social links', nl: 'Social-links' },
      },
      admin: {
        description: {
          en: 'Social media buttons shown in the footer. The icon follows the chosen platform.',
          nl: 'Social-mediaknoppen in de footer. Het icoon volgt het gekozen platform.',
        },
      },
      fields: [
        {
          name: 'platform',
          label: { en: 'Platform', nl: 'Platform' },
          type: 'select',
          required: true,
          options: [
            { label: 'Instagram', value: 'instagram' },
            { label: 'LinkedIn', value: 'linkedin' },
            { label: 'Facebook', value: 'facebook' },
          ],
        },
        {
          name: 'url',
          label: { en: 'URL', nl: 'URL' },
          type: 'text',
          required: true,
          validate: (value: unknown) => (value ? validateSafeUrl(value) : 'Required'),
        },
      ],
    },
    { name: 'copyright', label: { en: 'Copyright', nl: 'Copyright' }, type: 'text' },
  ],
}
