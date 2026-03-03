import React, { useRef, useState, useEffect } from 'react';
import moment from 'moment';
import { Icon } from './lib/icon';
import { cn } from '../utills';

import { listen } from "@tauri-apps/api/event";
import useActivityStore from '../stores/activity-store';

export default function ScreenshotsBlock() {

    const screenshots = useActivityStore((state) => state.screenshots);
    const updateScreenshots = useActivityStore((state) => state.updateScreenshots);

    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [startX, setStartX] = useState(0);
    const [scrollLeft, setScrollLeft] = useState(0);

    useEffect(() => {
        const unlisten = listen<string>("screenshot-saved", (event) => {
          let new_screen = {
            url: event.payload,
            timeStamp: moment(),
          };
      
          console.log('new screenshot', new_screen);
      
          updateScreenshots(new_screen); // Оновлюємо з одним новим скріншотом
        });
      
        return () => {
          unlisten.then((unsub) => unsub());
        };
      }, []);

    const onMouseDown = (e: React.MouseEvent) => {
        setIsDragging(true);
        setStartX(e.pageX - (scrollContainerRef.current?.offsetLeft || 0));
        setScrollLeft(scrollContainerRef.current?.scrollLeft || 0);
    };

    const onMouseMove = (e: React.MouseEvent) => {
        if (!isDragging) return;
        const x = e.pageX - (scrollContainerRef.current?.offsetLeft || 0);
        const walk = (x - startX) * 2;
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollLeft = scrollLeft - walk;
        }
    };

    const onMouseUp = () => {
        setIsDragging(false);
    };

    return (
        <>
            <div className='py-8 text-center rounded-[4px]'>
                <p className={cn('mb-3 text-title font-semibold', {
                    'text-left': screenshots.length > 0
                })}>Latest Screen Capture</p>

                {screenshots.length === 0 && <>
                    <div className='h-[135px] bg-[#F3F4F6] flex item justify-center items-center'>
                        <Icon icon='icon-photo' className='w-8 h-8 text-muted' fillColor='#AFB2B8' />
                    </div>
                    <p className='text-center mt-2 text-[14px] text-muted font-medium'>No captures yet</p>
                </>}

                {screenshots.length > 0 && (
                    <div
                        className='scrollable-container'
                        ref={scrollContainerRef}
                        onMouseDown={onMouseDown}
                        onMouseMove={onMouseMove}
                        onMouseUp={onMouseUp}
                        onMouseLeave={onMouseUp}
                    >
                        {screenshots.slice(-5).reverse().map((screenshot: any, index: number) => (
                            <div key={index} className='scrollable-item select-none'>
                                <img src={`data:image/png;base64,${screenshot.url}`} alt='screenshot' className='rounded-[4px] h-auto min-w-[250px] max-w-[250px] pointer-events-none' />
                                <p className='text-left text-muted text-[14px] mt-2'>{moment(screenshot.timestamp).format('hh:mm A')}</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}
