import React, { useState, useEffect, useRef } from 'react';
import { useUser, useAuth } from '@clerk/clerk-react';
import avatar from '../assets/images/avatar.svg';
import { Icon } from './lib/icon';
import useActivityStore from '../stores/activity-store';
import moment from 'moment';

export default function TrackerHeader() {
    const { isLoaded, isSignedIn, user } = useUser();
    const { signOut } = useAuth();

    const [dropdown, setDropdown] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const lastPush = useActivityStore((state) => state.last_push_time);

    useEffect(() => {
        let lastPush = localStorage.getItem('last_push_time');
        if (lastPush) {
            useActivityStore.getState().updateLastPushTime(lastPush);
        }
    }, []);

    const handleSignOut = () => {
        if (!isLoaded || !isSignedIn) return null;

        // clear all local storage
        localStorage.clear();

        signOut();
    };

    const handleClickOutside = (e: MouseEvent) => {
        if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
            setDropdown(false);
        }
    };

    useEffect(() => {
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    return (
        <div className='relative p-4 flex justify-between items-center'>
            <div
                onClick={() => setDropdown(!dropdown)}
                className='flex items-center gap-2 duration-300 hover:bg-gray-100 px-4 pl-0 rounded-full cursor-pointer relative'
            >
                {
                    user?.hasImage === false
                        ? <img src={avatar} alt='user' className='w-8 h-8 rounded-full' />
                        : <img src={user?.imageUrl} alt='user' className='w-8 h-8 rounded-full' />
                }
                <p className='text-title text-[14px] font-semibold'>{user?.firstName} {user?.lastName?.slice(0, 1)}.</p>

                {
                    dropdown && (
                        <div
                            ref={dropdownRef}
                            className='absolute left-0 top-12 bg-white shadow-md rounded-md w-48 border border-muted/20 px-3 py-2'
                        >
                            <p className='text-[14px] font-semibold text-title' onClick={handleSignOut}>Log out</p>
                        </div>
                    )
                }
            </div>

            <div className='text-right'>
                <p className='text-muted text-[12px] font-medium'>Last Data Push</p>
                <p className='flex items-center justify-end'>
                    <Icon icon='icon-checkmark' className='w-4 h-4 mr-1' fillColor='#16A34A' />
                    <span className='text-[11px] font-bold text-title'>{
                        lastPush
                            ? moment(lastPush).format('LT')
                            : 'No data'
                    }</span>
                </p>
            </div>
        </div>
    );
}
