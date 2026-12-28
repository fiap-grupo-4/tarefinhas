export const evidenceExtensions = ['jpg', 'png', 'webp'] as const;
export type EvidenceExtension = (typeof evidenceExtensions)[number];

export interface EvidenceOwner {
  familyId: string;
  childId: string;
  occurrenceId: string;
}

/** Upload time in milliseconds, which has 13 digits until the year 2286. */
const generatedFileName = new RegExp(`^\\d{13}\\.(?:${evidenceExtensions.join('|')})$`);

const folderOf = (owner: EvidenceOwner) =>
  `${owner.familyId}/${owner.childId}/${owner.occurrenceId}/`;

export function createEvidencePath(
  owner: EvidenceOwner,
  uploadedAt: Date,
  extension: EvidenceExtension,
): string {
  return `${folderOf(owner)}${uploadedAt.getTime()}.${extension}`;
}

/**
 * Accepts only what `createEvidencePath` generates for this occurrence. The path comes from the
 * child device and is later signed by the guardian's session, so a prefix check is not enough:
 * `..`, `?` and similar would point the guardian's request somewhere else.
 */
export function isEvidencePathOf(owner: EvidenceOwner, path: string): boolean {
  const folder = folderOf(owner);
  return path.startsWith(folder) && generatedFileName.test(path.slice(folder.length));
}
