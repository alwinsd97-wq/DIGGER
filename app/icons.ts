import downloadIcon from 'lucide-static/icons/download.svg?raw'
import pencilIcon from 'lucide-static/icons/pencil.svg?raw'
import folderIcon from 'lucide-static/icons/folder.svg?raw'
import typeIcon from 'lucide-static/icons/type.svg?raw'
import userRoundIcon from 'lucide-static/icons/user-round.svg?raw'
import mountainIcon from 'lucide-static/icons/mountain.svg?raw'
import plusIcon from 'lucide-static/icons/plus.svg?raw'
import xIcon from 'lucide-static/icons/x.svg?raw'
import rectangleHorizontalIcon from 'lucide-static/icons/rectangle-horizontal.svg?raw'
import checkIcon from 'lucide-static/icons/check.svg?raw'
import refreshCwIcon from 'lucide-static/icons/refresh-cw.svg?raw'
import hashIcon from 'lucide-static/icons/hash.svg?raw'
import trash2Icon from 'lucide-static/icons/trash-2.svg?raw'
import moveIcon from 'lucide-static/icons/move.svg?raw'
import rotateCcwIcon from 'lucide-static/icons/rotate-ccw.svg?raw'
import bookOpenIcon from 'lucide-static/icons/book-open.svg?raw'

// Undo, redo, shuffle and expand selected through Supericons (Lucide, ISC).
const icons: Record<string, string> = {
  undo: '<svg class="lucide lucide-undo" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M3 7v6h6" /> <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" /> </svg>',
  redo: '<svg class="lucide lucide-redo" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M21 7v6h-6" /> <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7" /> </svg>',
  shuffle:
    '<svg class="lucide lucide-shuffle" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="m18 14 4 4-4 4" /> <path d="m18 2 4 4-4 4" /> <path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22" /> <path d="M2 6h1.972a4 4 0 0 1 3.6 2.2" /> <path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45" /> </svg>',
  expand:
    '<svg class="lucide lucide-expand" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="m15 15 6 6" /> <path d="m15 9 6-6" /> <path d="M21 16v5h-5" /> <path d="M21 8V3h-5" /> <path d="M3 16v5h5" /> <path d="m3 21 6-6" /> <path d="M3 8V3h5" /> <path d="M9 9 3 3" /> </svg>',
  download: downloadIcon,
  pencil: pencilIcon,
  folder: folderIcon,
  type: typeIcon,
  'user-round': userRoundIcon,
  mountain: mountainIcon,
  plus: plusIcon,
  x: xIcon,
  'rectangle-horizontal': rectangleHorizontalIcon,
  check: checkIcon,
  'refresh-cw': refreshCwIcon,
  hash: hashIcon,
  'trash-2': trash2Icon,
  move: moveIcon,
  'rotate-ccw': rotateCcwIcon,
  'book-open': bookOpenIcon,
}

export function icon(name: string) {
  return icons[name].replace('<svg ', '<svg aria-hidden="true" focusable="false" ')
}
