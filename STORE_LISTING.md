# ClipMD

## Short description

Preview and copy just the selected part of a page as Markdown.

## Detailed description

Select text on a web page and click ClipMD to preview it as Markdown. Choose **Copy Markdown** to paste formatted text into your notes, or **Copy as plain text** to use the browser’s selection text. Reopen the popup after changing your selection.

ClipMD uses page markup to recognize emphasis, links, lists, quotes, code blocks and simple tables. It treats the first table row as a header. The result may differ from the original source. Selections inside frames and browser-restricted pages are unsupported.

Conversion runs locally. No account, tracking or remote requests.

## Permissions

- `activeTab` grants temporary access to the current tab when you open ClipMD.
- `scripting` runs a local function in the main frame to read the DOM selection, formatting context and base URL for links.
- `clipboardWrite` writes the chosen format when you click a copy button. ClipMD never reads the clipboard.

## Single-page reviewer test

1. Open https://example.org/ in a normal tab. Clear the selection and click ClipMD. Expect a prompt to select text.
2. Close the popup and select only the words “Example Domain” in the heading. Click ClipMD. Expect a Markdown heading with no paragraph text.
3. Click **Copy Markdown** and paste into a text editor. Verify the pasted text matches the preview.
4. On the same page, select the heading again and reopen ClipMD. Click **Copy as plain text** and paste. Expect “Example Domain” without heading markers.
5. Select just a few words in the paragraph and reopen ClipMD. Verify the preview reflects the new selection.

## Submission checklist

- [ ] Use the name and descriptions above. Suggested categories are Productivity for Edge and Other or a relevant productivity category for AMO.
- [ ] Upload `dist/clipmd-chrome.zip` to Edge Add-ons and `dist/clipmd-firefox.zip` to Firefox AMO. Both contain readable source at the archive root under `src/`.
- [ ] Declare no data collection. Supply the text of PRIVACY.md or a public link to it where requested.
- [ ] Provide publisher contact details, the 128 px icon and a popup screenshot using public sample text. Include the reviewer steps above.
- [ ] Check the version against any prior release and run the test on each target browser before submission.
