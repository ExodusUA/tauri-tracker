import logotype from '../assets/images/logotype.svg'
import clerk from '../assets/images/clerk.png'
import { Link } from 'react-router-dom'
import AuthSignIn from '../components/auth-signin'
//import AuthSignIn from '@/components/auth-signin'

export default function SignUp() {

    return (
        <div className='pt-8 relative h-screen'>

            <img className='m-auto mb-8' src={logotype} width={47} height={200} alt='image' />

            <h1 className='text-center font-bold text-title'>Sign in to NorthernNode</h1>
            <h2 className='text-center text-subtitle text-[14px] font-medium'>Welcome back! Please sign in continue</h2>

            <AuthSignIn />

            <div className=' fixed bottom-0 left-0 w-full'>
                <div className='py-5 px-6'>
                    <p className='text-[14px] text-center font-medium text-[#4B5563]'><Link to={'#'}>Terms of Service</Link> <span className='text-muted'>and</span> <Link to={'#'}>Privacy Policy</Link></p>
                </div>

                <div className='bg-[#F3F4F6]'>
                    <div className='py-5 px-6 flex items-center justify-center gap-2 '>
                        <span className='text-[14px] font-medium text-[#4B5563]'>Secured by</span>
                        <img src={clerk} width={70} height={20} alt='clerk' />
                    </div>
                </div>
            </div>
        </div>
    )
}
