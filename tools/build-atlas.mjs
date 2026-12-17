import {atlas} from '../src/atlas.mjs'
import {writeFileSync} from 'node:fs'
import {file,hash} from '../src/page.mjs'
const html=await atlas()
writeFileSync(file('../Character-Atlas.html'),html)
console.log('Character Atlas',hash(html))
