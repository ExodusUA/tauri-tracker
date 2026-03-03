
import { cn } from '../utills'
import {
    Bar,
    BarChart,
    CartesianGrid,
    Legend,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { LegendType } from 'recharts';
import useActivityStore from '../stores/activity-store';
import { useEffect, useState } from 'react';
import moment from 'moment';

const legendPayload: any[] = [
    {
        id: "clicks",
        value: "Clicks",
        type: "square" as LegendType,
        color: "#888B93",
        fontSize: "12px",
    },
    {
        id: "mousemovements",
        value: "Mouse movements",
        type: "square" as LegendType,
        color: "#888B93",
        fontSize: "12px",
    },
    {
        id: "keystrokes",
        value: "Keystrokes",
        type: "square" as LegendType,
        color: "#111827",
        fontSize: "12px",
    },
];

const CustomLegend = () => {
    return (
        <ul className='flex gap-3 justify-center relative bottom-6 left-3' style={{ fontSize: '12px', padding: 0, margin: 0, listStyleType: 'none' }}>
            {legendPayload.map((entry: any, index: any) => (
                <li className='flex items-center gap-1' key={`item-${index}`}>
                    <div className={`w-3 h-3`} style={{ backgroundColor: entry.color }}></div>
                    <p>{entry.value}</p>
                </li>
            ))}
        </ul>
    );
};

export default function ActivitiesBlock() {

    const activities = useActivityStore((state) => state.activity)
    const devDetails = useActivityStore((state) => state.devDetails)

    const thisWeek = devDetails?.currentWeek
    const thisMonth = devDetails?.currentMonth

    const [data, setData] = useState<any[]>([])

    useEffect(() => {
        if (activities === null) return

        const data = activities.map((activity) => ({
            name: moment(activity?.timeStamp).format('hh:mm'),
            keystrokes: activity?.activity?.keyboard,
            mousemovements: activity?.activity?.mouseMove,
            clicks: activity?.activity?.mouseClick
        }))
        console.log(data)
        setData(data)
    }, [activities])

    function getSummary(hours: any, minutes: any) {
        let allMinutes = hours * 60 + minutes
        let remainingHours = Math.floor(allMinutes / 60)
        let remainingMinutes = allMinutes % 60

        return `${remainingHours}hrs ${remainingMinutes}m`
    }

    return (
        <div className='pb-10'>
            <p className='mb-3 text-title font-semibold'>Activities today</p>
            <BarChart
                className='relative right-6'
                width={360}
                height={230}
                data={data}
                margin={{
                    top: 30,
                    right: 5,
                }}

            >
                <Legend layout="horizontal"
                    verticalAlign="top" content={<CustomLegend />} />
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12 }}
                />
                <YAxis
                    axisLine={false}
                    tickCount={5}
                    interval={0}
                    tick={{ fontSize: 12 }}
                    domain={[0, 80]}
                    ticks={[0, 20, 40, 60, 80]}
                />

                <Bar dataKey="keystrokes" stackId="a" fill="#111827" barSize={16} />
                <Bar dataKey="mousemovements" stackId="a" fill="#888B93" barSize={16} />
                <Bar dataKey="clicks" stackId="a" fill="#B8BABE" barSize={16} />

                <Tooltip cursor={false} content={<CustomTooltip />} />

            </BarChart>


            <div className='py-6'>
                <p className='text-center text-[16px] font-medium text-title mb-2'>This week</p>
                <div className='flex text-[14px] font-thin text-title/80 w-full items-end'>
                    <div>This Week</div>
                    <div className='flex-grow border-b border-dashed border-title/80 mx-2 h-[35px]'></div>
                    <div>
                        {
                            getSummary(thisWeek?.activeTime.hours + thisWeek?.breakTime.hours + thisWeek?.awayTime.hours, thisWeek?.activeTime.min + thisWeek?.breakTime.min + thisWeek?.awayTime.min)
                        }
                    </div>
                </div>
                <div className='flex text-[14px] font-thin text-title/80 w-full items-end'>
                    <div>Active time remaining</div>
                    <div className='flex-grow border-b border-dashed border-title/80 mx-2 h-[35px]'></div>
                    <div>{thisWeek?.activeTime.hours}hrs {thisWeek?.activeTime.min}m</div>
                </div>
                <div className='flex text-[14px] font-thin text-title/80 w-full items-end'>
                    <div>Break time</div>
                    <div className='flex-grow border-b border-dashed border-title/80 mx-2 h-[35px]'></div>
                    <div>{thisWeek?.breakTime.hours}hrs {thisWeek?.breakTime.min}m</div>
                </div>
                <div className='flex text-[14px] font-thin text-title/80 w-full items-end'>
                    <div>Away time</div>
                    <div className='flex-grow border-b border-dashed border-title/80 mx-2 h-[35px]'></div>
                    <div>{thisWeek?.awayTime.hours}hrs {thisWeek?.awayTime.hours}m</div>
                </div>
            </div>

            <div>

                <p className='text-center text-[16px] font-medium text-title mb-2'>This month</p>
                <div className='flex text-[14px] font-thin text-title/80 w-full items-end'>
                    <div>This Month</div>
                    <div className='flex-grow border-b border-dashed border-title/80 mx-2 h-[35px]'></div>
                    <div>
                        {
                            getSummary(thisMonth?.activeTime.hours + thisMonth?.breakTime.hours + thisMonth?.awayTime.hours, thisMonth?.activeTime.min + thisMonth?.breakTime.min + thisMonth?.awayTime.min)
                        }
                    </div>
                </div>
                <div className='flex text-[14px] font-thin text-title/80 w-full items-end'>
                    <div>Active time remaining</div>
                    <div className='flex-grow border-b border-dashed border-title/80 mx-2 h-[35px]'></div>
                    <div>{thisMonth?.activeTime.hours}hrs {thisMonth?.activeTime.min}m</div>
                </div>
                <div className='flex text-[14px] font-thin text-title/80 w-full items-end'>
                    <div>Break time</div>
                    <div className='flex-grow border-b border-dashed border-title/80 mx-2 h-[35px]'></div>
                    <div>{thisMonth?.breakTime.hours}hrs {thisMonth?.breakTime.min}m</div>
                </div>
                <div className='flex text-[14px] font-thin text-title/80 w-full items-end'>
                    <div>Away time</div>
                    <div className='flex-grow border-b border-dashed border-title/80 mx-2 h-[35px]'></div>
                    <div>{thisMonth?.awayTime.hours}hrs {thisMonth?.awayTime.hours}m</div>
                </div>

            </div>

        </div>
    )
}

const CustomTooltip = ({ active, payload }: any) => {

    console.log(payload)

    if (active && payload && payload.length) {

        return (
            <div className={cn('items-center gap-2 text-[14px] rounded-lg px-3 py-1 bg-[#111827] text-white border border-white', {
            })}>
                {
                    payload.map((entry: any, index: any) => (
                        <div className='flex items-center gap-1' key={`item-${index}`}>
                            <p style={{ margin: 0, fontWeight: 'bold' }}>{legendPayload.find((i) => i.id === entry.name).value}:</p>
                            <p style={{ margin: 0 }}>{entry.value}</p>
                        </div>
                    ))
                }
            </div>
        );
    }

    return null;
};