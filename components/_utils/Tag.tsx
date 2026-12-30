export default function Tag ({ text, bgColor = 'bg-sky-700' }: { text: string, bgColor?: string }) {
  return (
    <span className={`inline-block h-min whitespace-nowrap rounded-lg px-2 py-0.5 text-sm text-white shadow-sm ${bgColor}`}>
      {text}
    </span>
  )
}

export const ConditionTag = ({ condition }: { condition: 'new' | 'used' }) => (
  condition === 'used' ? <Tag text="Used" bgColor="bg-yellow-700" /> : <Tag text="New" />
)
