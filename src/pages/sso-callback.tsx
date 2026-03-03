

import { AuthenticateWithRedirectCallback } from "@clerk/clerk-react";
import * as React from "react";


export default function SSOCallback() {
   

    return (
        <div
            role="status"
            aria-label="Loading"
            aria-describedby="loading-description"
            className="flex items-center justify-center"
        >
            Loading...
            <AuthenticateWithRedirectCallback />
        </div>
    );
}
