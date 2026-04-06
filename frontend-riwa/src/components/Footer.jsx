import React from 'react'

const Footer = () => {
    return (
        <div>
            <footer className='mt-12 text-center'>
                <div className='backdrop-blur-xl bg-white/5 rounded-2xl p-6 border border-white/10'>
                    <p className='text-sm text-gray-400'>
                        &copy; {new Date().getFullYear()} RIWA -  Plateforme d’analyse de la qualité de l’eau

                    </p>
                </div>
            </footer>
        </div>
    )
}

export default Footer