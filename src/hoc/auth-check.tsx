import React, { ComponentType, ReactNode } from 'react';
import { useAuth } from '@clerk/clerk-react';


const WithAuth = <P extends object>(WrappedComponent: ComponentType<P>): React.FC<P> => {
    const WithAuth: React.FC<P> = (props) => {
        const { isSignedIn } = useAuth();

        if (isSignedIn === undefined) return null;

        if (!isSignedIn) {
            window.location.href = '/signup';
        }

        return <WrappedComponent {...props} />;
    };

    return WithAuth;
};

export default WithAuth;
