/**
 * Error Reporting Service
 * Automatically reports errors to email and creates GitHub issues
 */

interface ErrorReport {
  error: Error | string;
  context?: {
    endpoint?: string;
    method?: string;
    userId?: string;
    userAgent?: string;
    timestamp?: string;
    stack?: string;
    additionalInfo?: Record<string, any>;
  };
  severity?: 'low' | 'medium' | 'high' | 'critical';
  source?: 'api' | 'mobile' | 'system';
}

interface GitHubIssue {
  title: string;
  body: string;
  labels?: string[];
}

/**
 * Creates a GitHub issue for the error
 */
async function createGitHubIssue(report: ErrorReport): Promise<number | null> {
  const githubToken = process.env.GITHUB_TOKEN;
  const githubOwner = process.env.GITHUB_OWNER || 'darikchandler-cell';
  const githubRepo = process.env.GITHUB_REPO || 'ces-event-app';

  if (!githubToken) {
    console.warn('GITHUB_TOKEN not set, skipping GitHub issue creation');
    return null;
  }

  try {
    const errorMessage = typeof report.error === 'string' 
      ? report.error 
      : report.error.message || 'Unknown error';
    
    const errorStack = typeof report.error === 'string'
      ? report.context?.stack || 'No stack trace available'
      : report.error.stack || report.context?.stack || 'No stack trace available';

    const severity = report.severity || 'medium';
    const source = report.source || 'api';

    const issueTitle = `[${severity.toUpperCase()}] ${errorMessage.substring(0, 100)}`;
    
    const issueBody = `## Error Report

**Severity:** ${severity.toUpperCase()}
**Source:** ${source}
**Timestamp:** ${report.context?.timestamp || new Date().toISOString()}

### Error Message
\`\`\`
${errorMessage}
\`\`\`

### Stack Trace
\`\`\`
${errorStack}
\`\`\`

### Context
${report.context?.endpoint ? `- **Endpoint:** ${report.context.method || 'N/A'} ${report.context.endpoint}` : ''}
${report.context?.userId ? `- **User ID:** ${report.context.userId}` : ''}
${report.context?.userAgent ? `- **User Agent:** ${report.context.userAgent}` : ''}

### Additional Information
\`\`\`json
${JSON.stringify(report.context?.additionalInfo || {}, null, 2)}
\`\`\`

---
*This issue was automatically created by the error reporting system.*`;

    const response = await fetch(
      `https://api.github.com/repos/${githubOwner}/${githubRepo}/issues`,
      {
        method: 'POST',
        headers: {
          'Authorization': `token ${githubToken}`,
          'Accept': 'application/vnd.github.v3+json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: issueTitle,
          body: issueBody,
          labels: ['bug', `severity:${severity}`, `source:${source}`, 'auto-reported'],
        } as GitHubIssue),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Failed to create GitHub issue:', response.status, errorText);
      return null;
    }

    const issue = await response.json() as { number?: number };
    console.log(`GitHub issue created: #${issue.number}`);
    return issue.number ?? null;
  } catch (error) {
    console.error('Error creating GitHub issue:', error);
    return null;
  }
}

/**
 * Sends error report via email
 */
async function sendEmailReport(report: ErrorReport, githubIssueNumber?: number): Promise<boolean> {
  const emailService = process.env.EMAIL_SERVICE || 'resend';
  const recipientEmail = process.env.ERROR_REPORT_EMAIL || 'darikchandler@gmail.com';

  const errorMessage = typeof report.error === 'string' 
    ? report.error 
    : report.error.message || 'Unknown error';
  
  const errorStack = typeof report.error === 'string'
    ? report.context?.stack || 'No stack trace available'
    : report.error.stack || report.context?.stack || 'No stack trace available';

  const severity = report.severity || 'medium';
  const source = report.source || 'api';

  const emailSubject = `[CES Event App] ${severity.toUpperCase()} Error: ${errorMessage.substring(0, 60)}`;
  
  const emailBody = `
Error Report - CES Event App

Severity: ${severity.toUpperCase()}
Source: ${source}
Timestamp: ${report.context?.timestamp || new Date().toISOString()}
${githubIssueNumber ? `GitHub Issue: #${githubIssueNumber}` : ''}

Error Message:
${errorMessage}

Stack Trace:
${errorStack}

Context:
${report.context?.endpoint ? `Endpoint: ${report.context.method || 'N/A'} ${report.context.endpoint}` : ''}
${report.context?.userId ? `User ID: ${report.context.userId}` : ''}
${report.context?.userAgent ? `User Agent: ${report.context.userAgent}` : ''}

Additional Information:
${JSON.stringify(report.context?.additionalInfo || {}, null, 2)}
`;

  try {
    if (emailService === 'resend') {
      const resendApiKey = process.env.RESEND_API_KEY;
      if (!resendApiKey) {
        console.warn('RESEND_API_KEY not set, skipping email notification');
        return false;
      }

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || 'errors@ces-event-app.com',
          to: recipientEmail,
          subject: emailSubject,
          text: emailBody,
          html: `
            <h2>Error Report - CES Event App</h2>
            <p><strong>Severity:</strong> ${severity.toUpperCase()}</p>
            <p><strong>Source:</strong> ${source}</p>
            <p><strong>Timestamp:</strong> ${report.context?.timestamp || new Date().toISOString()}</p>
            ${githubIssueNumber ? `<p><strong>GitHub Issue:</strong> <a href="https://github.com/${process.env.GITHUB_OWNER || 'darikchandler-cell'}/${process.env.GITHUB_REPO || 'ces-event-app'}/issues/${githubIssueNumber}">#${githubIssueNumber}</a></p>` : ''}
            
            <h3>Error Message</h3>
            <pre style="background: #f4f4f4; padding: 10px; border-radius: 4px;">${errorMessage}</pre>
            
            <h3>Stack Trace</h3>
            <pre style="background: #f4f4f4; padding: 10px; border-radius: 4px; white-space: pre-wrap;">${errorStack}</pre>
            
            <h3>Context</h3>
            <ul>
              ${report.context?.endpoint ? `<li><strong>Endpoint:</strong> ${report.context.method || 'N/A'} ${report.context.endpoint}</li>` : ''}
              ${report.context?.userId ? `<li><strong>User ID:</strong> ${report.context.userId}</li>` : ''}
              ${report.context?.userAgent ? `<li><strong>User Agent:</strong> ${report.context.userAgent}</li>` : ''}
            </ul>
            
            <h3>Additional Information</h3>
            <pre style="background: #f4f4f4; padding: 10px; border-radius: 4px;">${JSON.stringify(report.context?.additionalInfo || {}, null, 2)}</pre>
          `,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Failed to send email:', response.status, errorText);
        return false;
      }

      console.log('Error report email sent successfully');
      return true;
    } else {
      // Fallback: Use console for development
      console.error('Email service not configured. Error report:', {
        subject: emailSubject,
        body: emailBody,
      });
      return false;
    }
  } catch (error) {
    console.error('Error sending email report:', error);
    return false;
  }
}

/**
 * Main function to report an error
 * Creates GitHub issue and sends email notification
 */
export async function reportError(report: ErrorReport): Promise<{
  githubIssueNumber?: number;
  emailSent: boolean;
}> {
  try {
    // Determine severity if not provided
    if (!report.severity) {
      const errorMessage = typeof report.error === 'string' 
        ? report.error 
        : report.error.message || '';
      
      if (errorMessage.toLowerCase().includes('unauthorized') || 
          errorMessage.toLowerCase().includes('forbidden')) {
        report.severity = 'low';
      } else if (errorMessage.toLowerCase().includes('database') ||
                 errorMessage.toLowerCase().includes('connection')) {
        report.severity = 'high';
      } else if (errorMessage.toLowerCase().includes('internal server')) {
        report.severity = 'critical';
      } else {
        report.severity = 'medium';
      }
    }

    // Add timestamp if not provided
    if (!report.context) {
      report.context = {};
    }
    if (!report.context.timestamp) {
      report.context.timestamp = new Date().toISOString();
    }

    // Create GitHub issue first
    const githubIssueNumber = await createGitHubIssue(report);

    // Send email notification
    const emailSent = await sendEmailReport(report, githubIssueNumber ?? undefined);

    return {
      githubIssueNumber: githubIssueNumber ?? undefined,
      emailSent,
    };
  } catch (error) {
    // Don't throw errors from error reporting to avoid infinite loops
    console.error('Error in reportError function:', error);
    return {
      emailSent: false,
    };
  }
}

/**
 * Helper to extract error details from various error types
 */
export function extractErrorDetails(error: unknown): {
  message: string;
  stack?: string;
  name?: string;
} {
  if (error instanceof Error) {
    return {
      message: error.message,
      stack: error.stack,
      name: error.name,
    };
  }
  
  if (typeof error === 'string') {
    return {
      message: error,
    };
  }

  return {
    message: 'Unknown error occurred',
  };
}


