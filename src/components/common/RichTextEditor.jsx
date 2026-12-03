import { lazy, Suspense } from 'react'

// Jodit rich-text editor, loaded only on the pages that use it
const JoditEditor = lazy(() => import('jodit-react'))

const CONFIG = {
  readonly: false,
  height: 320,
  placeholder: 'Write the description here...',
  toolbarAdaptive: true,
  askBeforePasteHTML: false,
  askBeforePasteFromWord: false,
  defaultActionOnPaste: 'insert_clear_html',
  buttons: 'bold,italic,underline,strikethrough,|,ul,ol,|,font,fontsize,brush,paragraph,|,align,|,link,table,hr,|,undo,redo,|,eraser,source,fullsize',
}

// `onChange` gets the HTML when the editor loses focus (updating on every keystroke makes the cursor jump)
export default function RichTextEditor({ value, onChange, placeholder }) {
  return (
    <Suspense fallback={<div className="h-[320px] rounded border border-slate-300 flex items-center justify-center text-sm text-slate-500">Loading editor...</div>}>
      <JoditEditor
        value={value || ''}
        config={placeholder ? { ...CONFIG, placeholder } : CONFIG}
        onBlur={onChange}
      />
    </Suspense>
  )
}
