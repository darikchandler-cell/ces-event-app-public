/**
 * Strips HTML tags from a string, leaving only the text content
 * @param html - String that may contain HTML tags
 * @returns Plain text without HTML tags
 */
export function stripHtmlTags(html: string | null | undefined): string {
  if (!html) return '';
  
  // Remove HTML tags using regex
  // This handles most common cases but may not handle all edge cases
  return html
    .replace(/<[^>]*>/g, '') // Remove HTML tags
    .replace(/&nbsp;/g, ' ') // Replace &nbsp; with space
    .replace(/&amp;/g, '&') // Replace &amp; with &
    .replace(/&lt;/g, '<') // Replace &lt; with <
    .replace(/&gt;/g, '>') // Replace &gt; with >
    .replace(/&quot;/g, '"') // Replace &quot; with "
    .replace(/&#39;/g, "'") // Replace &#39; with '
    .replace(/&apos;/g, "'") // Replace &apos; with '
    .trim();
}

/**
 * Formats event description for display
 * Strips HTML and ensures proper formatting
 * @param description - Event description that may contain HTML
 * @returns Formatted description ready for display
 */
export function formatEventDescription(description: string | null | undefined): string {
  if (!description) return 'No description available.';
  
  const stripped = stripHtmlTags(description);
  return stripped || 'No description available.';
}


