import React from 'react';

interface FormattedContentProps {
  content: string;
  className?: string;
}

/**
 * Detects if content contains HTML tags
 */
function containsHTML(text: string): boolean {
  if (!text) return false;
  // Check for common HTML tags
  const htmlTagPattern = /<[^>]+>/;
  return htmlTagPattern.test(text);
}

/**
 * Converts plain text URLs to clickable links
 */
function convertURLsToLinks(text: string): string {
  if (!text) return text;
  
  // URL pattern: matches http://, https://, or www.
  const urlPattern = /(https?:\/\/[^\s<>"{}|\\^`\[\]]+|www\.[^\s<>"{}|\\^`\[\]]+)/gi;
  
  return text.replace(urlPattern, (url) => {
    // Ensure protocol for www. URLs
    const href = url.startsWith('http') ? url : `https://${url}`;
    return `<a href="${href}" target="_blank" rel="noopener noreferrer" class="text-blue-600 dark:text-blue-400 hover:underline break-all">${url}</a>`;
  });
}

/**
 * Beautifies HTML content by:
 * - Ensuring proper spacing
 * - Making links clickable and styled
 * - Formatting paragraphs
 * - Preserving line breaks
 * - Adding proper styling to common elements
 */
function beautifyHTML(html: string): string {
  if (!html) return '';

  let beautified = html
    // Normalize whitespace in tags (but preserve content whitespace)
    .replace(/>\s+</g, '><')
    // Add line breaks after block elements for readability
    .replace(/<\/(p|div|h[1-6]|li|tr|ul|ol)>/gi, '</$1>\n')
    // Ensure links have proper styling and target="_blank" for external links
    .replace(/<a\s+([^>]*?)>/gi, (match, attrs) => {
      // Check if href exists
      if (!attrs.includes('href=')) {
        return match;
      }
      
      let newAttrs = attrs;
      
      // Add target="_blank" and rel for external links if not present
      if (!attrs.includes('target=')) {
        newAttrs += ' target="_blank"';
      }
      if (!attrs.includes('rel=')) {
        newAttrs += ' rel="noopener noreferrer"';
      }
      
      // Add classes if not present
      if (!attrs.includes('class=')) {
        newAttrs += ' class="text-blue-600 dark:text-blue-400 hover:underline break-all"';
      } else {
        // Append to existing classes
        newAttrs = newAttrs.replace(/class="([^"]*)"/, (_, classes) => {
          return `class="${classes} text-blue-600 dark:text-blue-400 hover:underline break-all"`;
        });
      }
      
      return `<a ${newAttrs}>`;
    })
    // Ensure paragraphs have proper spacing
    .replace(/<p\s*>/gi, '<p class="mb-3">')
    .replace(/<p\s+([^>]*?)>/gi, (match, attrs) => {
      if (!attrs.includes('class=')) {
        return `<p ${attrs} class="mb-3">`;
      } else {
        // Append mb-3 to existing classes if not present
        if (!attrs.includes('mb-')) {
          return match.replace(/class="([^"]*)"/, (_, classes) => {
            return `class="${classes} mb-3"`;
          });
        }
      }
      return match;
    })
    // Style headings
    .replace(/<h([1-6])\s*>/gi, '<h$1 class="font-bold mt-4 mb-2 text-gray-900 dark:text-white">')
    .replace(/<h([1-6])\s+([^>]*?)>/gi, (match, level, attrs) => {
      if (!attrs.includes('class=')) {
        return `<h${level} ${attrs} class="font-bold mt-4 mb-2 text-gray-900 dark:text-white">`;
      }
      return match;
    })
    // Style lists
    .replace(/<ul\s*>/gi, '<ul class="list-disc list-inside mb-3 space-y-1">')
    .replace(/<ol\s*>/gi, '<ol class="list-decimal list-inside mb-3 space-y-1">')
    // Style list items
    .replace(/<li\s*>/gi, '<li class="ml-4">')
    // Convert line breaks to <br> tags in plain text sections
    .replace(/([^>])\n([^<])/g, '$1<br>$2');

  return beautified;
}

/**
 * Component that auto-detects HTML and beautifies it when displayed
 */
export function FormattedContent({ content, className = '' }: FormattedContentProps) {
  if (!content) {
    return null;
  }

  const hasHTML = containsHTML(content);

  if (hasHTML) {
    // Beautify and render HTML
    const beautified = beautifyHTML(content);
    
    return (
      <div
        className={className}
        dangerouslySetInnerHTML={{ __html: beautified }}
        style={{
          wordBreak: 'break-word',
          overflowWrap: 'break-word',
        }}
      />
    );
  }

  // Plain text - convert URLs to links and preserve line breaks
  const contentWithLinks = convertURLsToLinks(content);
  const hasLinks = contentWithLinks !== content;
  
  if (hasLinks) {
    // Content has URLs that were converted to links
    return (
      <div
        className={className}
        dangerouslySetInnerHTML={{ __html: contentWithLinks }}
        style={{
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          overflowWrap: 'break-word',
        }}
      />
    );
  }

  // Plain text without URLs - preserve line breaks
  return (
    <div className={className} style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
      {content}
    </div>
  );
}

