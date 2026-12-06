import { z } from 'zod';

function isValidWebsite(value: string): boolean {
  const trimmed = value.trim();
  if (/\s/.test(trimmed)) return false;

  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      url.hostname.includes('.') &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export const competitorFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Company name must be at least 2 characters')
    .max(120, 'Company name must be 120 characters or fewer'),
  website: z
    .string()
    .trim()
    .min(4, 'Website is required')
    .max(2048, 'Website must be 2048 characters or fewer')
    .refine(isValidWebsite, 'Enter a valid public URL, e.g. https://acme.com'),
  industry: z
    .string()
    .trim()
    .min(2, 'Industry must be at least 2 characters')
    .max(80, 'Industry must be 80 characters or fewer'),
  location: z
    .string()
    .trim()
    .min(2, 'Location must be at least 2 characters')
    .max(120, 'Location must be 120 characters or fewer'),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(3000, 'Description must be 3000 characters or fewer'),
  services: z
    .array(z.string().trim().min(1).max(80))
    .max(30, 'Add no more than 30 services'),
  technologies: z
    .array(z.string().trim().min(1).max(80))
    .max(30, 'Add no more than 30 technologies'),
});

export type CompetitorFormValues = z.infer<typeof competitorFormSchema>;

export const EMPTY_COMPETITOR_FORM: CompetitorFormValues = {
  name: '',
  website: '',
  industry: '',
  location: '',
  description: '',
  services: [],
  technologies: [],
};
