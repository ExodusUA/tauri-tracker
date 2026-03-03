import React from 'react';
import withAuth from '../hoc/auth-check';
import { SignOutButton } from '@clerk/clerk-react';

import TrackerHeader from '../components/tracker-header';
import TrackerBlock from '../components/tracker-block';
import ScreenshotsBlock from '../components/screenshots-block';
import screenshot from '../assets/images/screenshot.png'
import ActivitiesBlock from '../components/activities-block';

interface ProtectedRouteProps {
    // Інші пропси, якщо потрібно
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = () => {

    return (
        <div>
            <TrackerHeader />

            <div className='px-4 gid grid-cols-1 gap-4'>
                <TrackerBlock />
                <ScreenshotsBlock />
                <ActivitiesBlock />
            </div>

        </div>
    );
};

export default withAuth(ProtectedRoute);