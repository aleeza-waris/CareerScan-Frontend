import { z } from 'zod';
import type { TiptapDocument } from '@/lib/types';

type JsonRecord = Record<string, unknown>;

const allowedNodeTypes = new Set(['doc', 'paragraph', 'heading', 'bulletList', 'orderedList', 'listItem', 'text']);
const contentNodeTypes = new Set(['doc', 'paragraph', 'heading', 'bulletList', 'orderedList', 'listItem']);

function isRecord(value: unknown): value is JsonRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isValidTextNode(value: unknown): value is JsonRecord {
  if (!isRecord(value) || value.type !== 'text' || typeof value.text !== 'string') {
    return false;
  }
  if (value.marks === undefined) return true;
  if (!Array.isArray(value.marks)) return false;
  return value.marks.every((mark) =>
    isRecord(mark) && (mark.type === 'bold' || mark.type === 'italic')
  );
}

function isValidNode(value: unknown): value is JsonRecord {
  if (!isRecord(value) || typeof value.type !== 'string' || !allowedNodeTypes.has(value.type)) {
    return false;
  }

  const content = value.content === undefined ? [] : value.content;

  switch (value.type) {
    case 'doc':
      return Array.isArray(value.content) && value.content.every(isValidNode);
    case 'paragraph':
      return Array.isArray(content) && content.every(isValidTextNode);
    case 'heading':
      if (value.attrs) {
        if (
          !isRecord(value.attrs) ||
          typeof value.attrs.level !== 'number' ||
          !Number.isInteger(value.attrs.level) ||
          value.attrs.level < 1 ||
          value.attrs.level > 6
        ) {
          return false;
        }
      }
      return Array.isArray(content) && content.every(isValidTextNode);
    case 'bulletList':
    case 'orderedList':
      return Array.isArray(content) && content.every((item) =>
        isRecord(item) && item.type === 'listItem' && isValidNode(item)
      );
    case 'listItem':
      return Array.isArray(content) && content.every((child) =>
        isRecord(child) && child.type === 'paragraph' && isValidNode(child)
      );
    case 'text':
      return isValidTextNode(value);
  }
  return false;
}

function getNormalizedContentSize(value: JsonRecord): number {
  let addedSize = 0;
  if (contentNodeTypes.has(String(value.type)) && value.content === undefined) {
    addedSize += JSON.stringify({ ...value, content: [] }).length - JSON.stringify(value).length;
  }
  if (Array.isArray(value.content)) {
    for (const child of value.content) {
      if (isRecord(child)) addedSize += getNormalizedContentSize(child);
    }
  }
  return addedSize;
}

function isTiptapDocument(value: unknown): value is TiptapDocument {
  if (!isRecord(value) || value.type !== 'doc' || !isValidNode(value)) return false;
  try {
    return JSON.stringify(value).length + getNormalizedContentSize(value) <= 100000;
  } catch {
    return false;
  }
}

export const coverLetterContentSchema = z.object({
  content: z.string().trim().min(1, 'Cover letter content is required.').max(10000, 'Cover letters cannot exceed 10,000 characters.'),
});

export const tailoredCvGenerationSchema = z.object({
  cvVersionId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Choose a valid original CV.'),
  jobApplicationId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Choose a saved job for the selected CV.'),
});

export const coverLetterGenerationSchema = z.object({
  jobApplicationId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Choose a saved job.'),
});

export const tailoredCvContentSchema = z.object({
  content: z.custom<TiptapDocument>(
    isTiptapDocument,
    'The document is invalid or exceeds the 100,000 character limit.',
  ),
});
