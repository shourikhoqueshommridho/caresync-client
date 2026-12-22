"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { testimonials } from "./data";

export default function Testimonials() {
  const [active, setActive] = useState(0);
  const item = testimonials[active];

  const move = (direction: number) => {
    setActive((current) => (current + direction + testimonials.length) % testimonials.length);
  };

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-heading"
      className="card-surface flex min-h-[118px] flex-col justify-between rounded-2xl px-5 py-3 sm:px-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="testimonials-heading" className="flex items-center gap-2 text-[15px] font-extrabold tracking-tight text-navy">
          <Quote size={22} className="fill-primary text-primary" aria-hidden="true" />
          What Our Patients Say
        </h2>
        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-ink/90">
          Illustrative stories
        </span>
      </div>

      <div className="mt-2 flex items-center gap-3">
        <button
          type="button"
          aria-label="Previous testimonial"
          onClick={() => move(-1)}
          className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#f4f7ff] text-primary transition-colors hover:bg-[#e5edff]"
        >
          <ChevronLeft size={18} strokeWidth={2.2} aria-hidden="true" />
        </button>

        <Image
          src={item.image}
          alt={item.name}
          width={44}
          height={44}
          className="size-11 shrink-0 rounded-full bg-[#e9f1fd] object-cover object-top ring-2 ring-white"
        />

        <figure className="min-w-0 flex-1">
          <blockquote className="text-[11.5px] font-semibold leading-[1.5] text-navy sm:text-xs">
            &ldquo;{item.quote}&rdquo;
          </blockquote>
          <figcaption className="mt-0.5 text-[10.5px] font-semibold text-slate-ink/90">
            — {item.name}, {item.role}
          </figcaption>
        </figure>

        <button
          type="button"
          aria-label="Next testimonial"
          onClick={() => move(1)}
          className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#f4f7ff] text-primary transition-colors hover:bg-[#e5edff]"
        >
          <ChevronRight size={18} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-2 flex justify-center gap-1.5">
        {testimonials.map((testimonial, index) => (
          <button
            key={testimonial.id}
            type="button"
            aria-label={`Show testimonial ${index + 1}`}
            aria-current={active === index}
            onClick={() => setActive(index)}
            className={`h-2 cursor-pointer rounded-full transition-all ${
              active === index ? "w-4 bg-primary" : "w-1.5 bg-[#c9d6f2] hover:bg-blue-300"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
