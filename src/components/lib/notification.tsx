import { Icon } from "./icon"
import logotype from '../../assets/images/logotype.svg'

interface NotificationProps {
    children: React.ReactNode
}

export default function Notification({ children }: NotificationProps) {

    return (
        <>


            <div className="flex w-full flex-col items-center space-y-4 sm:items-end relative right-0">
                <div className="pointer-events-auto w-full max-w-sm overflow-hidden rounded-lg bg-white shadow-lg ring-1 ring-black ring-opacity-5 border border-[#D1D5DB]">
                    <div className="p-4">
                        <div className="flex items-center">
                            <div className="flex-shrink-0">
                                <img src={logotype} className="w-[47px]" alt="" />
                            </div>
                            <div className="ml-6 w-full text-[14px] text-title">
                                {children}
                            </div>
                            <div className="ml-4 flex flex-shrink-0">
                                <button
                                    
                                    type="button"
                                    className="rounded-md bg-white text-gray-400  border w-10 h-10 flex justify-center items-center">
                                    <span className="sr-only">Close</span>
                                    <Icon icon="icon-x" className="h-5 w-5" aria-hidden="true" fillColor="#111827" />

                                </button>
                            </div>
                        </div>
                    </div>
                </div>

            </div>

        </>
    )
}