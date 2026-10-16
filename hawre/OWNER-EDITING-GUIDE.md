# Hawre: editing Kurdish text and publishing your changes

Your project folder is `C:\Users\BRUSK\Desktop\Hawre-Source-v0.10\hawre`.
Your public website is https://hawre.arkanbeta.workers.dev.
Your GitHub repository is https://github.com/arkanbeta/hawre.

Save files in VS Code, preview and check them locally, commit and push to GitHub, then deploy to Cloudflare. GitHub stores the code; Cloudflare publishes and runs the website. This setup does not automatically deploy when you push to GitHub.

1. **Install the owner update once.**

   Save `Hawre-Edit-Update.mjs` in your Windows Downloads folder. In PowerShell, run these commands one at a time:

   ```powershell
   Set-Location "C:\Users\BRUSK\Desktop\Hawre-Source-v0.10\hawre"
   node "$env:USERPROFILE\Downloads\Hawre-Edit-Update.mjs" .
   ```

   When asked, paste your exact WhatsApp contact/share link copied from WhatsApp. Use the complete HTTPS link, not a spoken username or a display name. The updater accepts `wa.me` and `api.whatsapp.com` links. WhatsApp's official username instructions describe sharing a direct username link: https://faq.whatsapp.com/1561101675623754 .

   The update restores the thin slanted headline underline in the existing red color (`--rose`, currently `#8f3344`). It makes the footer read `arkanbeta`, in the existing small text style, as a subtle WhatsApp link. It also installs a command for recording your spelling corrections. It updates local files only. Previous edited files are backed up under `cloudflare\backups\owner-update-...`; that folder is ignored by Git. Your existing database configuration is not replaced.

   If you saved the installer somewhere else, use its actual path in the `node` command. Do not rename it to `.txt`.

2. **Open the correct folder in VS Code.**

   Choose **File → Open Folder** and select the `hawre` folder above. It contains `public`, `web`, `content`, `scripts`, `tests`, and `cloudflare`.

   Alternatively, from PowerShell in that folder:

   ```powershell
   code .
   ```

   If the `code` command is not available, use File → Open Folder instead. Press **Alt+Z** to wrap long lines. Keep files saved as **UTF-8**; the encoding appears in VS Code's status bar.

3. **Choose the correct file for your text.**

   All paths in this table are inside the `hawre` folder.

   | What you want to edit | File |
   | --- | --- |
   | Main homepage heading, game screens, buttons, help/privacy dialogs and messages shown during play | `public\app.mjs` |
   | Connection and server error messages | `public\remote.mjs` |
   | Browser tab title, description, header/navigation, footer, loading text and WhatsApp link | `web\index.html` |
   | All 58 questions and answer choices, including the sample question on the homepage | `content\questions.ckb.json` |
   | Colors, the red underline, font sizes and spacing | `public\styles.css` |

   Use **Ctrl+F** inside the chosen file. If you cannot find the wording, use **Ctrl+Shift+F** across the folder. In the search's “files to include” box, use:

   ```text
   public/app.mjs,public/remote.mjs,web/index.html,content/questions.ckb.json
   ```

   Change the Kurdish wording, and keep the surrounding code, quotes, backticks, HTML tags, commas, and `${...}` expressions intact. For example, the homepage heading is in `public\app.mjs`: search for `hero-highlight` to find its second line. Save with **Ctrl+S** or **File → Save All**.

   Do not edit `cloudflare\.generated\public`: it is rebuilt from your source files. Do not edit `public\questions.mjs` directly; the recording command generates it.

4. **For questions and answers, edit only the text fields.**

   In `content\questions.ckb.json`, each question has these editable fields:

   | Field | Meaning |
   | --- | --- |
   | `prompt` | Question shown to the person creating a game |
   | `friend_prompt` | Question shown to the friend playing it |
   | `options` → each `text` value | Visible answer choices |

   Edit the words inside the JSON double quotes. Preserve exactly one `{name}` in each `friend_prompt`: the website substitutes the creator's name there. If the same misspelling appears in both prompts, correct both.

   Keep question IDs such as `P151`, source IDs, option IDs such as `a` and `b`, question/option order, and metadata unchanged. Keep the JSON brackets and commas intact. The supported workflow is for wording corrections; adding/removing questions or options needs a separate code change.

   Leave `content\imports\2026-10-13-user-selected.md` as the original archived upload. The update records your later corrections separately, so you can change spelling without changing that archive.

5. **Record your reviewed corrections and rebuild the public question file.**

   Save your files first. Always run the following commands from the `hawre` folder:

   ```powershell
   Set-Location "C:\Users\BRUSK\Desktop\Hawre-Source-v0.10\hawre"
   node .\scripts\record-text-edits.mjs
   ```

   Running this command records that you, the owner, reviewed your new wording. It updates `content\owner-text-edits.json`, the content version and correction metadata, and `public\questions.mjs`. It validates the structure; it does not decide whether your Kurdish spelling is correct. It is also safe to run when you changed only interface text: it reports no new question wording changes.

   Then check the website:

   ```powershell
   npm.cmd --prefix .\cloudflare run check
   ```

   After this update, expect **61 passing tests**, followed by successful content validation and prepared browser assets. If anything fails, stop and copy the error. Keep the tests in place; they check game behavior and the recorded wording.

6. **Preview before publishing.**

   ```powershell
   npm.cmd --prefix .\cloudflare run dev
   ```

   This prepares a separate local database and starts a local copy of the site. If asked to apply local database migrations, confirm. Open **http://localhost:8787** in a browser on the same computer, or the localhost port shown by Wrangler if 8787 is busy. Use `localhost` for this preview.

   Check the red underline, lowercase footer, and your corrected wording. Click `arkanbeta` and confirm that WhatsApp opens your own chat/account. Opening the link does not send a message. Check a new game to see updated questions. Existing live games are snapshots and keep their original wording and scores.

   This local preview does not modify your live database. The current dev command copies static assets when it starts. After making more edits, save your files, stop the preview with **Ctrl+C**, record question edits again if needed, and rerun `npm.cmd --prefix .\cloudflare run dev`. Refresh the page. Do not assume a running preview has copied newly saved static files automatically.

   When finished previewing, press **Ctrl+C** in PowerShell to stop the local server. If Windows asks whether to terminate the batch job, answer **Y**. Your live website continues running.

7. **Commit the source changes and push them to GitHub.**

   Run these one at a time, still from the `hawre` folder:

   ```powershell
   git status
   git add -- public web content scripts tests README.md OWNER-EDITING-GUIDE.md
   git diff --cached --stat
   ```

   Review the listed files. This selects the application files used by this editing workflow. Your old `../package-lock.json` outside the `hawre` folder is not selected. Dependency folders, generated Cloudflare assets, local databases and backups are ignored by the existing Cloudflare `.gitignore`.

   Then:

   ```powershell
   git commit -m "Update Hawre styling and Kurdish text"
   git push
   ```

   A successful push to `https://github.com/arkanbeta/hawre.git` saves the changes on GitHub. If there is nothing to commit, Git will say so. If a command errors, stop and resolve that error before continuing; do not force-push.

8. **Deploy to Cloudflare.**

   ```powershell
   npm.cmd --prefix .\cloudflare run deploy
   ```

   This runs the checks again, builds the public files, applies any pending schema migrations, and uploads the updated website to your existing Worker and database. Ordinary wording and CSS changes do not need a new database or a new subdomain. You do not need `db:create` again. If your Cloudflare login expired, run `npm.cmd --prefix .\cloudflare run login`, finish signing in, and retry deployment.

   Wait for the final successful deployment output and the URL:

   ```text
   https://hawre.arkanbeta.workers.dev
   ```

   Open the public site and press **Ctrl+F5** on Windows if older styling is cached. Test a new game for updated question wording. Existing games keep their saved question snapshots; their scores are not rewritten by text edits.

9. **Later changes use the same workflow.**

   Edit → Save → Record wording corrections → Check → Preview → Commit → Push → Deploy.

   To change the WhatsApp destination later, edit the `href` on the `creator-contact` link in `web\index.html`, then use the same workflow. To change just the underline color, edit `background: var(--rose)` in the marked owner styling block near the end of `public\styles.css`; changing the global `--rose` variable also changes other red elements.

   You can undo an unsaved text mistake with **Ctrl+Z**. To undo a saved wording correction, put back the previous words and run the recording command again, then check, commit, push and deploy. Keep your normal Git history rather than deleting your repository or database.

Prepared for the source version pushed as `0b20c2c` with Wrangler `4.151.0`. Local preview and actual deployment use your own Windows installation and Cloudflare account.
