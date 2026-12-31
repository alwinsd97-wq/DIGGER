import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { readFileSync } from 'node:fs'

// Keep attribution with the downloadable HTML, even when it is copied on its own.
const licenses = [
  '@fontsource-variable/dm-sans',
  '@fontsource/press-start-2p',
  '@fontsource/silkscreen',
  '@fontsource/vt323',
  'lucide-static',
]
  .map((pkg) => pkg + '\n' + readFileSync('node_modules/' + pkg + '/LICENSE', 'utf8'))
  .join('\n\n')
export default defineConfig({
  plugins: [
    viteSingleFile(),
    {
      name: 'include-licenses',
      transformIndexHtml(html) {
        return html.replace(
          '</body>',
          () =>
            '<template id="credits">' +
            licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
            '</template></body>',
        )
      },
    },
  ],
  build: { target: 'es2022' },
})
