"use client"

import Autoplay from "embla-carousel-autoplay"
import { Children, useEffect, useState } from "react"

import { ListCard } from "@/components/list-card"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel"
import { cn } from "@/lib/utils"

/**
 * The home page's lists as a carousel: one row per slide, swipe or wait for it to move on,
 * dots underneath show how many there are and which one you're on. No arrow buttons.
 * One row is just a still card.
 */
export function HomeCarousel({ children }: { children: React.ReactNode }) {
  const slides = Children.toArray(children)
  const [api, setApi] = useState<CarouselApi>()
  const [current, setCurrent] = useState(0)
  // Stops for good once the person touches it, so it never moves under a thumb.
  const [autoplay] = useState(() => Autoplay({ delay: 5000, stopOnInteraction: true }))

  useEffect(() => {
    if (!api) return
    const onSelect = () => setCurrent(api.selectedScrollSnap())
    api.on("select", onSelect)
    return () => {
      api.off("select", onSelect)
    }
  }, [api])

  if (slides.length <= 1) return <ListCard>{slides}</ListCard>

  return (
    <div>
      <Carousel
        setApi={setApi}
        opts={{ loop: true }}
        plugins={[autoplay]}
        aria-label={`${slides.length} items`}
      >
        <CarouselContent>
          {slides.map((slide, i) => (
            <CarouselItem key={i}>
              <ListCard>{slide}</ListCard>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
      <div className="mt-2.5 flex items-center justify-center gap-1.5" aria-hidden="true">
        {slides.map((_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 rounded-full transition-all",
              i === current ? "w-5 bg-ink" : "w-1.5 bg-line"
            )}
          />
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {current + 1} of {slides.length}
      </p>
    </div>
  )
}
