import { useState } from 'react';
import { cn } from '../../utills';

interface InputProps {
    onChange: (value: string) => void;
    className?: string;
    value: string;
    placeholder: string;
    type?: string;

}


export default function Input({ onChange, className, value, placeholder, type = 'text' }: InputProps) {

    const [error, setError] = useState(null); // can be a string with an error message

    const handleChange = (e: any) => {
        onChange(e.target.value);
        
        // Add custom validation here if needed and update error state
        // setError('Custom error message');
    };

    return (
        <>
            <div className="relative mt-2 rounded-md shadow-sm">
                <input
                    type={type}
                    name="input"
                    id="input"
                    className={cn(`block focus:ring-0 focus:outline-0 text-[14px] w-full rounded-[6px] placeholder:text-[14px] py-1.5 pr-10 text-gray-900 pl-4  placeholder:text-gray-300 sm:text-sm sm:leading-6 border border-gray-200 ${className}`, {
                        'border-red-300 focus:ring-red-500': error,
                    })}
                    placeholder={placeholder}
                    value={value}
                    onChange={handleChange}
                    aria-invalid={error ? 'true' : 'false'}
                    aria-describedby={error ? 'input-error' : undefined}
                />
                
            </div>
            {error && (
                <p className="mt-2 text-sm text-red-600" id="input-error">
                    {error}
                </p>
            )}
        </>
    );
}
