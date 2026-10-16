import { recordOwnerTextEdits } from './owner-text-edits.mjs';

try {
  const result = recordOwnerTextEdits();
  console.log(result.output.trim());
  console.log(`${result.changed ? 'Recorded your reviewed wording edits' : 'No new wording changes'}; content version ${result.contentVersion}.`);
  console.log(`${result.corrections} current corrections recorded. Run the Cloudflare check before publishing.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
