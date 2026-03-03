"use client";

import { ClerkProp, useSignIn, useSignUp } from "@clerk/clerk-react";
import React, { useState } from 'react';
import { Button } from "./lib";
import { Icon } from "./lib/icon";
import Input from "./lib/input";
import { OAuthStrategy } from '@clerk/types';
import { IconDefinition } from "./lib/icon-generated";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

const oauthProviders = [
    { name: "Google", strategy: "oauth_google", icon: 'icon-google' },
    { name: "GitHub", strategy: "oauth_github", icon: 'icon-github' }
] satisfies {
    name: string;
    icon: IconDefinition;
    strategy: OAuthStrategy;
}[];

interface AuthSigninProps { }

const AuthSignIn: React.FC<AuthSigninProps> = () => {

    const navigate = useNavigate();

    const { signIn, isLoaded: signInLoaded, setActive: setActiveSignIn } = useSignIn();
    const { signUp, isLoaded: signUpLoaded, setActive: setActiveSignUp } = useSignUp();

    const [errorText, setErrorText] = React.useState<string | null>(null);

    const [isLoading, setIsLoading] = React.useState<boolean>(false);

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [repeatPassword, setRepeatPassword] = useState('')
    const [otpCode, setOtpCode] = useState('')

    const [pendingVerification, setPendingVerification] = useState(false);
    const [isRegistered, setIsRegistered] = useState<boolean | null>(null)

    async function handleAuth(provider: OAuthStrategy) {
        if (!signInLoaded) return null;

        try {
            await signIn.authenticateWithRedirect({
                strategy: provider,
                redirectUrl: "/sso-callback",
                redirectUrlComplete: "/"
            });
        } catch (error) {
            console.log(error);
        }
    }

    // Sign In

    async function handleEmailSignIn() {
        if (!email) {
            return toast.error('Please enter a valid email address');
        }

        if (!signInLoaded || !signIn) return;
        try {

            setIsLoading(true)

            const res = await signIn.create({ identifier: email, password: password.length > 0 ? password : undefined });

            if (res.status === 'needs_first_factor') {
                setIsRegistered(true);

            }

            if (res.status === 'complete') {
                await setActiveSignIn({ session: res.createdSessionId, });
                navigate('/')
            }

            setIsLoading(false)

        } catch (error: any) {
            if (error.errors[0].code === "form_identifier_not_found") {
                // if user hasn't registered yes, we request a password and register it 
                setIsRegistered(false);
                setIsLoading(false)
            }

            if (error.errors[0].code === "form_password_incorrect") {
                setErrorText('Password is incorrect');
                setIsLoading(false)
            }
        }
    }

    // Sign Up

    async function handleEmailSignUp() {
        if (!email) {
            return toast.error('Please enter a valid email address');
        }

        if (!password) {
            return toast.error('Please enter a password');
        }

        if (password !== repeatPassword) {
            return toast.error('Passwords do not match');
        }

        if (!signUpLoaded || !signUp) return;

        setIsLoading(true)

        try {
            const res = await signUp.create({ emailAddress: email, password });

            if (res.status === 'missing_requirements') {
                await signUp.prepareEmailAddressVerification({
                    strategy: 'email_code',
                });
                setPendingVerification(true);

            }

            if (res.status === 'abandoned') {
                /*
                setError(
                  'Sign up process was abandoned. Please try again or contact support.',
                );
                */

            }
        } catch (error: any) {
            console.log(error);
            toast.error('Something went wrong, please try again');
        }

        setIsLoading(false)

    }

    // Code verification + Sign Up

    async function handleEmailVerification() {
        if (!otpCode) {
            return toast.error('Please enter a valid verification code');
        }

        if (!signUpLoaded || !signUp) return;
        setIsLoading(true)
        try {
            const res = await signUp.attemptEmailAddressVerification({ code: otpCode });

            if (res.status === 'complete') {

                await setActiveSignUp({ session: res.createdSessionId });
                navigate('/')
            }
        } catch (error: any) {
            console.log(error);

            toast.error('Something went wrong, please try again');
        }
        setIsLoading(false)
    }

    // Separation of logic depending on the step / user status

    async function handleProcessAuth() {
        if (pendingVerification) {
            handleEmailVerification();
        } else {
            if (isRegistered === null || isRegistered === true) {
                handleEmailSignIn();
            } else {
                handleEmailSignUp();
            }
        }
    }
    return (
        <div className='p-8'>
            <div className='flex justify-between gap-4'>
                {
                    oauthProviders.map((provider) => (
                        <Button
                            onClick={() => handleAuth(provider.strategy)}
                            key={provider.name}
                            className='w-full flex justify-center items-center'
                            variant='outline'
                            size='md'>
                            <Icon icon={provider.icon} className='mr-2 w-4 h-4' fillColor='#111827' />
                            {provider.name}
                        </Button>
                    ))
                }
            </div>

            <div className='py-5 flex items-center gap-4'>
                <div className='w-full h-[1px] bg-subtitle'></div>
                <p className='text-title font-medium text-[14px]'>or</p>
                <div className='w-full h-[1px] bg-subtitle'></div>
            </div>

            {
                isRegistered === null && pendingVerification === false
                && <>
                    <div>
                        <p className='text-[14px] text-title font-medium'>Email adress</p>
                        <Input value={email} onChange={setEmail} className='mt-2' placeholder='Email adress' />
                    </div>
                </>
            }
            {
                isRegistered === true && <div>
                    <p className='text-[14px] text-title font-medium'>Password</p>
                    <Input value={password} onChange={setPassword} className='mt-2' placeholder='Password' />
                </div>
            }
            {
                isRegistered === false && pendingVerification === false && <>
                    <div className="mb-4">
                        <p className='text-[14px] text-title font-medium'>Password</p>
                        <Input value={password} onChange={setPassword} className='mt-2' placeholder='Password' />
                    </div>

                    <div>
                        <p className='text-[14px] text-title font-medium'>Repeat password</p>
                        <Input value={repeatPassword} onChange={setRepeatPassword} className='mt-2' placeholder='Repeat password' />
                    </div>
                </>
            }

            {
                pendingVerification && <div>
                    <p className='text-[14px] text-title font-medium'>Verification code</p>
                    <Input value={otpCode} onChange={setOtpCode} className='mt-2' placeholder='Verification code' />
                </div>
            }

            <Button loading={isLoading} onClick={handleProcessAuth} className='w-full mt-4' variant='solid' size='md'>
                Continue
            </Button>

            {
                errorText && <p className='text-red-500 mt-2 text-[14px]'>{errorText}</p>
            }

        </div>
    );
};

export default AuthSignIn;
