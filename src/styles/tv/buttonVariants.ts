import { tv } from "tailwind-variants";

export const buttonVariants = tv({
    base: "px-4 transition font-bebas text-2xl text-center md:text-3xl lg:text-4xl md:px-6 md:py-1.5 motion-safe:hover:-translate-y-0.5 cursor-pointer active:shadow-none active:scale-95 duration-300 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-on-primary",
    variants: {
        buttonVariant: 
        {
        secondary: "bg-secondary-strong text-on-secondary shadow-(--box-shadow-on-primary) hover:shadow-(--box-shadow-tertiary)",
        "secondary-reversed": "bg-on-secondary text-secondary-strong shadow-(--box-shadow-on-primary) hover:shadow-(--box-shadow-tertiary)",
        "on-secondary": "bg-primary text-on-secondary shadow-(--box-shadow-on-secondary) hover:shadow-(--box-shadow-tertiary)",
        tertiary: "bg-tertiary text-on-tertiary shadow-(--box-shadow-on-primary) hover:shadow-(--box-shadow-secondary)",
        "simple-link": "bg-transparent text-on-tertiary hover:text-on-primary",
        }
        

    },
})