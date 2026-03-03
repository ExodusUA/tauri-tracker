import { forwardRef } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import loadingImage from "../../assets/images/loading.svg";

import { cn } from "../../utills";

const buttonVariants = cva(
    "flex justify-center rounded-[6px] duration-300 text-[14px] gap-2 items-center",
    {
        variants: {
            variant: {
                solid: "bg-primary text-white hover:opacity-80",
                outline: "border border-subtitle text-[#4B5563] bg-white hover:bg-[#F9FAFB]",
            },

            size: {
                md: "py-2 px-4 h-[40px]",
            },
        },
        defaultVariants: {
            variant: "solid",
            size: "md",
        },
    }
);

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
    asChild?: boolean;
    loading?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant, size, loading, disabled, asChild = false, ...props }, ref) => {
        const Comp = "button";

        return (
            <Comp
                style={{ background: disabled ? "#33354F" : "" }}
                className={cn(buttonVariants({ variant, size, className }))}
                ref={ref}
                disabled={loading || disabled}
                {...props}
            >

                {props.children}
                {
                    loading && <img className="w-[20px] h-[20px]" src={loadingImage} alt="loading" />
                }

            </Comp>
        );
    }
);
Button.displayName = "Button";

export { Button, buttonVariants };
