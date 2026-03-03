import axios from 'axios';
import path from 'path';
import fs from 'fs';
import { invoke } from '@tauri-apps/api';
import useActivityStore from '../stores/activity-store';

interface SaveScreenshotsParams {
    projectID: string;
    devID: string;
    date: string;
    screenshots: string[];

}
export async function saveScreenshots({ projectID, devID, date, screenshots }: SaveScreenshotsParams) {
    const filenames = screenshots.map(screenshot => screenshot.split(/[/\\]/).pop() as string);
    const devDetails = useActivityStore.getState().devDetails;

    const body = {
        bucketName: devDetails?.blobLocation || "nn-tracker",
        fileNames: filenames,
        s3Path: `${projectID}/${devID}/${date}`
    };

    try {

        const response = await fetch(`${process.env.REACT_APP_API_URL}/api/generate-presigned-url`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const data = await response.json();

        const presignedUrls = data.urls.map(({ url }: { url: string }) => (

            {
                fileName: filenames[0],
                url
            }));

        await invoke('upload_files_to_s3', { urls: presignedUrls });

        console.log('Files uploaded successfully!');

        const screenUrl = `${body.bucketName}/${body.s3Path}/${filenames[0]}`;
        return screenUrl;
    } catch (error) {
        console.error('Error when uploading files to bucket:', error);
    }
}


export async function sendActivity(projectID: number, devID: string, activity: Array<any>) {
    console.log('Sending activity:', activity);
    try {
        const response = await axios.post(`${process.env.REACT_APP_API_URL}/api/SendDevDetails/${devID}/${projectID}`, activity);

        if (response.status === 200) {
            console.log('Activity sent successfully!');

            let storedActivity = JSON.parse(localStorage.getItem('activity') || '[]');
            console.log('Stored activity before update:', storedActivity);

            // Зрізаємо до останніх 5 записів і додаємо нову активність
            storedActivity = storedActivity.slice(-5);
            storedActivity = [...storedActivity, activity[0]];

            console.log('Updated stored activity:', storedActivity);

            localStorage.setItem('activity', JSON.stringify(storedActivity));
            return true;
        } else {
            console.error('Error when sending activity:', response);
            return false;
        }
    } catch (error) {
        console.error('Error when sending activity:', error);
        return false;
    }
}

export async function getActivity(devID: string) {

    try {
        const response = await axios.get(`${process.env.REACT_APP_API_URL}/api/GetDevDetails/${devID}`);

        return response.data;
    } catch (error) {
        console.error('Error when getting activity:', error);
        return null
    }
}
