import { create } from 'zustand'
import { getActivity } from '../actions/actions'

type Store = {
    activity: Array<Activity>
    devDetails: any
    last_push_time: string | null
    screenshots: object[]
    updateActivity: (data: Activity) => void
    loadActivityFromAPI: (devID: string) => void
    saveActivity: () => void
    updateLastPushTime: (time: string) => void
    updateScreenshots: (screenshots: object) => void
}

interface DevDetails {
    ProjectID: number
    hostURL: string
    blobLocation: string
    currentWeek: {
        activeTime: {
            hours: number
            min: number
            seconds: number
        }
        breakTime: {
            hours: number
            min: number
            seconds: number
        }
        awayTime: {
            hours: number
            min: number
            seconds: number
        }
    }
    currentMonth: {
        activeTime: {
            hours: number
            min: number
            seconds: number
        }
        breakTime: {
            hours: number
            min: number
            seconds: number
        }
        awayTime: {
            hours: number
            min: number
            seconds: number
        }
    }
    dailyWorkHourRequirement: string
    numberOfWorkDaysPerWeek: string

}

interface Activity {
    timeStamp: string
    screenshotURL: string
    activity: {
        keyboard: number
        mouseMove: number
        mouseClick: number
        timeActive: {
            hours: number
            min: number
            seconds: number
        }
        timeInactive: {
            hours: number
            min: number
            seconds: number
        }
        breakTime: {
            hours: number
            min: number
            seconds: number
        }
        awayTime: {
            hours: number
            min: number
            seconds: number
        }
    }
}

const useActivityStore = create<Store>((set) => ({
    activity: JSON.parse(localStorage.getItem('activity') || '[]'),
    last_push_time: null,
    devDetails: null,
    screenshots: [],
    updateLastPushTime: (time: string) => set({ last_push_time: time }),
    updateActivity: (data: Activity) =>
        set((state) => {
            const updatedActivity = [...state.activity, data];
            localStorage.setItem('activity', JSON.stringify(updatedActivity));
            return { activity: updatedActivity };
        }),
        updateScreenshots: (newScreenshot: any) => set((state) => ({
            screenshots: [...state.screenshots, newScreenshot],
          })),
    loadActivityFromAPI: async (devID: string) => {
        const localActivity = JSON.parse(localStorage.getItem('activity') || '[]');

        try {
            const apiActivity: DevDetails[] = await getActivity(devID)

            console.log('apiActivity', apiActivity)

            set({ devDetails: apiActivity });

            set({ activity: localActivity });
            //localStorage.setItem('activity', JSON.stringify(mergedActivity));
        } catch (error) {
            console.error('Помилка завантаження даних з API:', error);
        }
    },

    saveActivity: () => {
        set({ activity: [] });
        localStorage.removeItem('activity');
    },
}));


export default useActivityStore;