// Publish only public website files. Vercel builds api/ as a separate function.
import { cpSync, mkdirSync } from 'node:fs'
const publicFiles = ['index.html', 'style.css', 'js', 'images', 'video', 'fonts']
mkdirSync('dist', { recursive: true })
for (const file of publicFiles) cpSync(file, 'dist/' + file, { recursive: true })
console.log('Static files ready in dist/')
