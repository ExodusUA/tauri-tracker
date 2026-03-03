import { useState, useEffect, useRef } from 'react';
import moment from 'moment';
import { cn } from '../utills';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import { toast } from 'react-toastify';
import Notification from './lib/notification';
import { invoke } from '@tauri-apps/api';
import useActivityStore from '../stores/activity-store';
import { saveScreenshots, sendActivity } from '../actions/actions';
import { useClerk } from '@clerk/clerk-react';

export default function TrackerBlock() {

    const { user, loaded } = useClerk();

    const devID = user?.emailAddresses[0].emailAddress

    const activity = useActivityStore(state => state.activity);
    const devDetails = useActivityStore(state => state.devDetails);
    const updateActivity = useActivityStore(state => state.updateActivity);
    const loadActivityFromAPI = useActivityStore(state => state.loadActivityFromAPI)
    const updateLastPushTime = useActivityStore(state => state.updateLastPushTime);

    const [timeProgress, setTimeProgress] = useState(0);

    const [trackerStarted, setTrackerStarted] = useState(false);
    const [timer, setTimer] = useState(0);
    const [breakTimer, setBreakTimer] = useState(0);
    const [isBreakActive, setIsBreakActive] = useState(false);
    const [awayTimer, setAwayTimer] = useState(0);
    const [awayActive, setAwayActive] = useState(false);
    const [preAway, setPreAway] = useState(false);

    const workIntervalRef = useRef<number | null>(null);
    const breakIntervalRef = useRef<number | null>(null);
    const screenshotIntervalRef = useRef<number | null>(null);
    const pushIntervalRef = useRef<number | null>(null);
    const awayIntervalRef = useRef<number | null>(null);

    const updateActivityRef = useRef<number | null>(null);

    const timerRef = useRef(timer);
    const breakTimerRef = useRef(breakTimer);
    const awayTimerRef = useRef(awayTimer);


    useEffect(() => {
        if (loaded === false) return
        loadActivityFromAPI(devID || '');

        let localActivity = localStorage.getItem('local-activity');

        if (localActivity) {
            let data = JSON.parse(localActivity);
            setTimer(data.active_time);
            setBreakTimer(data.break_time);
            setAwayTimer(data.away_time);
        }

    }, [loaded]);

    const handleStartTracker = async () => {

        toast(<Notification>
            <p>Time tracking started for:</p>
            <p>Project name and description ...</p>
        </Notification>);
        setTrackerStarted(true);

        setIsBreakActive(false);
        startInterval();
    };

    const handleStartBreak = () => {
        toast(<Notification>
            <p>Break started</p>
            <p>Enjoy your break!</p>
        </Notification>);

        setIsBreakActive(true);
        stopInterval();
    };

    const handleEndBreak = () => {
        toast(<Notification>
            <p>Break ended</p>
            <p>Back to work!</p>
        </Notification>);
        setIsBreakActive(false);

    };

    const handleFinishWork = () => {
        toast(<Notification>
            <p>Time tracking stopped.</p>
        </Notification>);
        setTrackerStarted(false);



        stopInterval();
    };

    const startInterval = () => {

        if (trackerStarted === true && isBreakActive === false) {
            if (awayActive === false) {
                workIntervalRef.current = window.setInterval(() => {
                    setTimer(prevTimer => prevTimer + 1);
                }, 1000);
            } else {
                awayIntervalRef.current = window.setInterval(() => {
                    setAwayTimer(prevAwayTimer => prevAwayTimer + 1);
                }, 1000);
            }

            screenshotIntervalRef.current = window.setInterval(() => {
                takeData();
            }, 10000);
        } else if (isBreakActive === true) {

            breakIntervalRef.current = window.setInterval(() => {
                setBreakTimer(prevBreakTimer => prevBreakTimer + 1);
            }, 1000);
        }

        pushIntervalRef.current = window.setInterval(() => {
            handlePushActivity();
        }, 300000);

        updateActivityRef.current = window.setInterval(() => {
            saveActivity()
        }, 1000);

    };

    const saveActivity = async () => {
        let data = {
            clear_time: moment().add(7, 'days').format(),
            active_time: timerRef.current,
            break_time: breakTimerRef.current,
            away_time: awayTimerRef.current
        }

        localStorage.setItem('local-activity', JSON.stringify(data));
    }

    useEffect(() => {
        timerRef.current = timer;
    }, [timer]);

    useEffect(() => {
        breakTimerRef.current = breakTimer;
    }, [breakTimer]);

    useEffect(() => {
        awayTimerRef.current = awayTimer;
    }, [awayTimer]);

    const stopInterval = () => {
        if (workIntervalRef.current) {
            clearInterval(workIntervalRef.current);
            workIntervalRef.current = null;
        }
        if (breakIntervalRef.current) {
            clearInterval(breakIntervalRef.current);
            breakIntervalRef.current = null;
        }
        if (screenshotIntervalRef.current) {
            clearInterval(screenshotIntervalRef.current);
            screenshotIntervalRef.current = null;
        }

        if (pushIntervalRef.current) {
            clearInterval(pushIntervalRef.current);
            pushIntervalRef.current = null;
        }

        if (awayIntervalRef.current) {
            clearInterval(awayIntervalRef.current);
            awayIntervalRef.current = null;
        }

        if (updateActivityRef.current) {
            clearInterval(updateActivityRef.current);
            updateActivityRef.current = null;
        }
    };

    useEffect(() => {
        if (trackerStarted) {
            startInterval();
        }
        return () => {
            stopInterval();
        };
    }, [trackerStarted, isBreakActive, awayActive]);

    useEffect(() => {
        let limitSeconds = Number(devDetails?.dailyWorkHourRequirement) * 3600;
        let progress = (timer / limitSeconds) * 100;

        setTimeProgress(progress);
    }, [timer]);

    async function takeData() {
        try {
            console.log('Taking screenshot...');
            const path = await invoke<[Array<number>, string]>('take_screenshot');
            console.log(path)

            console.log('Screenshot saved at:', path[1]);

            const screenshot_url = await saveScreenshots({
                projectID: devDetails.ProjectID,
                devID: devID || '',
                date: moment().format('YYYY-MM-DD'),
                screenshots: [path[1]]
            });

            await handleProcessData(path[0], screenshot_url);


        } catch (error) {
            console.error('Error capturing screenshot:', error);
        }

    }

    const handleProcessData = async (path: number[], screenshot_url: any) => {

        const clicks = path[0];
        const mousemovements = path[1];
        const keystrokes = path[2];

        if (clicks === 0 && mousemovements === 0 && keystrokes === 0) {
            console.log('No activity detected');

            console.log(activity)

           
            const now = moment();

            const recentActivity = activity.filter((entry: any) => {
                const entryTime = moment(entry.timeStamp);
                return now.diff(entryTime, 'minutes') <= 5;
            });

            const isInactive = recentActivity.every((entry: any) => {
                return entry.activity.keyboard === 0 && entry.activity.mouseMove === 0 && entry.activity.mouseClick === 0;
            });

            console.log('Is inactive:', isInactive);

            if (isInactive) {
                setAwayActive(true);
            } else {
                setAwayActive(false);
            }
        } else {
            setAwayActive(false);
        }

        console.log(`Clicks: ${clicks}, Mouse movements: ${mousemovements}, Keystrokes: ${keystrokes}`);

        let data = {
            timeStamp: moment().format(),
            screenshotURL: screenshot_url,
            activity: {
                keyboard: keystrokes,
                mouseMove: mousemovements,
                mouseClick: clicks,
                timeActive: {
                    hours: Math.floor(timer / 3600),
                    min: Math.floor((timer % 3600) / 60),
                    seconds: timer % 60
                },
                timeInactive: {
                    hours: 0,
                    min: 0,
                    seconds: 0
                },
                breakTime: {
                    hours: Math.floor(breakTimer / 3600),
                    min: Math.floor((breakTimer % 3600) / 60),
                    seconds: breakTimer % 60
                },
                awayTime: {
                    hours: 0,
                    min: 0,
                    seconds: 0
                }
            }
        }

        updateActivity(data);
        updateLastPushTime(moment().format());

        let activityData = [data];

        let stored_activity = JSON.parse(localStorage.getItem('stored-activity') || '[]');

        if (stored_activity.length > 0) {
            activityData = [...stored_activity, data];
        }

        const activityUpdated = await sendActivity(devDetails.ProjectID, devID || '', activityData)

        if (activityUpdated) {

            // If activity is updated, clear local storage
            localStorage.setItem('stored-activity', '[]');
        } else {

            // If activity is not updated, store activity in local storage and try again later
            let stored_activity = JSON.parse(localStorage.getItem('stored-activity') || '[]');
            stored_activity.push(data);
            localStorage.setItem('stored-activity', JSON.stringify(stored_activity));
        }

    }

    const handlePushActivity = async () => {
        try {
            console.log('Pushing activity to API...');
            await sendActivity(devDetails.ProjectID, devID || '', activity);
        } catch (error) {
            console.error('Error when sending activity:', error);
        }
    }

    return (
        <div className={cn('bg-[#F3F4F6] py-8 text-center rounded-[4px] duration-300', {
            'bg-[#1F2937]': isBreakActive,
        })}>
            <div className='grid grid-cols-1 gap-2.5'>
                <p className={cn('text-base', {
                    'text-white': isBreakActive,
                })}>{moment().format('YYYY/MM/DD')} - Today</p>

                <div className='flex items-center gap-3 justify-center'>
                    <p className={cn('text-[48px] text-title font-bold', {
                        'text-white': isBreakActive,
                    })}>{formatTime(isBreakActive ? breakTimer : timer, 'large', isBreakActive)}</p>
                </div>

                <div className='flex items-center justify-center gap-2'>
                    <CircularProgressbar
                        className='max-w-[14px] h-[50px]'
                        value={timeProgress || 0}
                        styles={buildStyles({
                            pathColor: isBreakActive ? 'white' : '#111827',
                            trailColor: isBreakActive ? '#374151' : '#D1D5DB',
                        })}
                    />
                    <p className={cn('text-muted text-xs text-medium', {
                        'text-white': isBreakActive,
                    })}>
                        {
                            timeProgress < 100 ? `${devDetails?.dailyWorkHourRequirement - Math.floor(timer / 3600)}` : '0'
                        }
                        hrs work remaining</p>
                </div>
            </div>

            <div className='flex justify-center gap-10'>
                {
                    trackerStarted && !isBreakActive && <div className={cn('w-[90px] h-[90px] rounded-full bg-secondary/20 flex items-center justify-center my-10')}>
                        <button className={cn('w-[80px] h-[80px] rounded-full font-bold text-[16px] duration-300 hover:opacity-80', {
                            'bg-secondary text-white': !isBreakActive,
                            'bg-white text-secondary': isBreakActive,
                        })} onClick={handleStartBreak}>Take <br /> break</button>
                    </div>
                }

                {
                    isBreakActive && <div className={cn('w-[90px] h-[90px] rounded-full bg-white/20 flex items-center justify-center my-10')}>
                        <button className='w-[80px] h-[80px] rounded-full bg-white text-secondary font-bold text-[16px] duration-300 hover:opacity-80' onClick={handleEndBreak}>Return <br /> to work</button>
                    </div>
                }

                {
                    !isBreakActive && <div className={cn('w-[90px] h-[90px] rounded-full bg-primary/20 flex items-center justify-center my-10')}>
                        <button className={cn('w-[80px] h-[80px] rounded-full font-bold text-[16px] duration-300 hover:opacity-80', {
                            'bg-primary text-white': !isBreakActive,
                            'bg-white text-primary': isBreakActive,
                        })} onClick={trackerStarted ? handleFinishWork : handleStartTracker}>
                            {
                                trackerStarted ? <span>Finish</span> : <span>Start <br /> Work</span>
                            }
                        </button>
                    </div>
                }
            </div>

            <div className='flex justify-between'>
                <div className='text-center w-1/3'>
                    <p className={cn('text-muted text-xs mb-2', {
                        'text-white': isBreakActive,
                    })}>Active time</p>
                    <p className={cn('text-[16px] text-title font-medium', {
                        'text-white': isBreakActive,
                    })}>{formatTime(timer, 'small', isBreakActive)}</p>
                </div>

                <div className='text-center w-1/3'>
                    <p className={cn('text-muted text-xs mb-2', {
                        'text-white': isBreakActive,
                    })}>Break time</p>
                    <p className={cn('text-[16px] text-title font-medium', {
                        'text-white': isBreakActive,
                    })}>{formatTime(breakTimer, 'small', isBreakActive)}</p>
                </div>

                <div className='text-center w-1/3'>
                    <p className={cn('text-muted text-xs mb-2', {
                        'text-white': isBreakActive,
                    })}>Away time</p>
                    <p className={cn('text-[16px] text-title font-medium', {
                        'text-white': isBreakActive,
                    })}>{formatTime(awayTimer, 'small', isBreakActive)}</p>
                </div>


            </div>
        </div>
    );
}

export const formatTime = (seconds: number, size: string, isBreakActive: boolean) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);

    if (size === 'large') return (
        <div className='flex gap-4'>
            <div>
                <span className='font-bold'>{hrs.toString().padStart(2)}</span>
                <span className={cn('font-medium text-[24px] text-muted', {
                    'text-[#D1D5DB]': isBreakActive,
                })}>{'hrs '}</span>
            </div>
            <div>
                <span className='font-bold'>{mins.toString().padStart(2, '0')}</span>
                <span className={cn('font-medium text-[24px] text-muted', {
                    'text-[#D1D5DB]': isBreakActive,
                })}>{'m'}</span>
            </div>
        </div>
    );

    if (size === 'small') return (
        <div className='flex gap-1 justify-center'>
            <div>
                <span className='font-bold'>{hrs.toString().padStart(2)}</span>
                <span className={cn('font-light text-xs text-muted', {
                    'text-[#D1D5DB]': isBreakActive,
                })}>{'hrs '}</span>
            </div>
            <div>
                <span className='font-bold'>{mins.toString().padStart(2, '0')}</span>
                <span className={cn('font-light text-xs text-muted', {
                    'text-[#D1D5DB]': isBreakActive,
                })}>{'m'}</span>
            </div>
        </div>
    );
};