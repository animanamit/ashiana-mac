import { toast } from "sonner"

export interface CopyOptions {
  preserveFormatting?: boolean
  includeRichText?: boolean
}

export async function copyToClipboard(text: string, options: CopyOptions = {}) {
  const { preserveFormatting = true, includeRichText = true } = options

  // Guard against SSR and missing APIs
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    console.warn('Clipboard API not available in SSR environment')
    return Promise.reject(new Error('Clipboard API not available in SSR'))
  }

  try {
    // Modern clipboard API with rich text support
    if (typeof navigator.clipboard !== 'undefined' && 
        typeof window.ClipboardItem !== 'undefined' &&
        navigator.clipboard && 
        window.ClipboardItem) {
      
      const items: Record<string, Blob> = {}

      // Always include plain text
      items["text/plain"] = new Blob([text], { type: "text/plain" })

      if (includeRichText && preserveFormatting) {
        // Convert plain text to HTML with preserved formatting
        const htmlContent = convertToRichText(text)
        items["text/html"] = new Blob([htmlContent], { type: "text/html" })

        // Add RTF format for better Word compatibility
        const rtfContent = convertToRTF(text)
        items["text/rtf"] = new Blob([rtfContent], { type: "text/rtf" })
      }

      const clipboardItem = new ClipboardItem(items)
      await navigator.clipboard.write([clipboardItem])

      toast.success("Copied to clipboard", {
        description: "Document copied with formatting preserved for pasting into Word/Pages",
      })
    } else if (navigator.clipboard?.writeText) {
      // Fallback to simple text clipboard if available
      await navigator.clipboard.writeText(text)
      toast.success("Copied to clipboard", {
        description: "Document copied as plain text",
      })
    } else {
      throw new Error("No clipboard API available")
    }
  } catch (error) {
    console.error("Failed to copy to clipboard:", error)

    // Final fallback - create temporary textarea (only if DOM is available)
    if (typeof document !== 'undefined') {
      try {
        const textarea = document.createElement("textarea")
        textarea.value = text
        textarea.style.position = "fixed"
        textarea.style.opacity = "0"
        document.body.appendChild(textarea)
        textarea.select()

        const success = document.execCommand("copy")
        document.body.removeChild(textarea)

        if (success) {
          toast.success("Copied to clipboard", {
            description: "Document copied (fallback method)",
          })
        } else {
          throw new Error("execCommand failed")
        }
      } catch (fallbackError) {
        toast.error("Copy failed", {
          description: "Unable to copy to clipboard. Please select and copy manually.",
        })
        throw fallbackError
      }
    } else {
      toast.error("Copy failed", {
        description: "Clipboard functionality not available.",
      })
      throw new Error("No clipboard functionality available")
    }
  }
}

function convertToRichText(text: string): string {
  // Convert plain text to HTML while preserving line breaks and basic formatting
  const html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n\n/g, "</p><p>")
    .replace(/\n/g, "<br>")

  // Wrap in proper HTML structure
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
          font-size: 11pt;
          line-height: 1.4;
          color: #000;
          margin: 0;
          padding: 0;
        }
        p {
          margin: 0 0 12pt 0;
        }
      </style>
    </head>
    <body>
      <p>${html}</p>
    </body>
    </html>
  `.trim()
}

function convertToRTF(text: string): string {
  // Basic RTF conversion for Word compatibility
  const rtfText = text.replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}").replace(/\n/g, "\\par ")

  return `{\\rtf1\\ansi\\deff0 {\\fonttbl {\\f0 Times New Roman;}} \\f0\\fs22 ${rtfText}}`
}

export function formatTextForDisplay(text: string): string {
  // Normalize spaces but preserve line breaks
  return text
    .replace(/[^\S\r\n]+/g, " ")     // collapse spaces/tabs, keep \r/\n
    .replace(/\n{3,}/g, "\n\n")      // limit blank lines to max 1
    .trim()
}