import Image from "next/image"

export function Logo({ className }: { className?: string }) {
  return (
    <Image 
      src="/logo.png" 
      alt="AyeroNode Logo" 
      width={36} 
      height={36} 
      className={`rounded-lg object-contain ${className || ""}`}
      priority
    />
  )
}
