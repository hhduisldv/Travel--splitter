import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { loginWithNickname, getCurrentUser } from '../services/supabase'

export default function Home() {
  const navigate = useNavigate()
  const [nickname, setNickname] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    // 若已登录则直接跳过
    if (getCurrentUser()) {
      navigate('/dashboard')
    }
  }, [navigate])

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!nickname.trim()) return

    setIsLoading(true)
    try {
      await loginWithNickname(nickname)
      navigate('/dashboard')
    } catch (err) {
      console.error('Login failed', err)
      alert('登录失败，可能是数据库连接不通：' + err.message)
    } finally {
      setIsLoading(false)
    }
  }
  
  return (
    <div className="min-h-screen bg-theme-navy flex flex-col items-center justify-center p-6 text-theme-text-main md:p-12 lg:p-24 selection:bg-theme-light-blue selection:text-theme-navy">
      <div className="w-full max-w-md bg-theme-surface/50 backdrop-blur-md rounded-3xl p-8 shadow-2xl shadow-black/40 border border-theme-surface flex flex-col items-center
                      md:max-w-lg md:p-12 transform transition-all duration-500 ease-out">
        <div className="w-20 h-20 mb-6 rounded-3xl bg-gradient-to-br from-theme-light-blue to-theme-dark-green flex items-center justify-center shadow-[0_0_20px_rgba(100,255,218,0.2)]">
          <span className="text-3xl font-bold text-theme-navy">TS</span>
        </div>
        <h1 className="text-3xl font-bold mb-2 tracking-widest text-white md:text-4xl text-center">TRAVEL SPLITTER</h1>
        <p className="mt-4 mb-10 text-sm text-theme-text-muted text-center max-w-[90%] md:text-base leading-relaxed">
          响应式冷淡极简 Web 记账本。<br/>跨平台支持，纯粹为结账而生。
        </p>

        <form onSubmit={handleLogin} className="w-full flex flex-col gap-4">
          <div className="w-full">
            <input 
              type="text" 
              placeholder="给自己取个好听的昵称吧" 
              className="w-full bg-theme-navy border border-theme-text-muted/30 rounded-2xl px-5 py-4 text-white placeholder-theme-text-muted/60 focus:outline-none focus:border-theme-light-blue transition-colors"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              disabled={isLoading}
              maxLength={20}
              required
            />
          </div>
          <button 
            type="submit"
            disabled={!nickname.trim() || isLoading}
            className="w-full h-14 rounded-2xl bg-theme-light-blue text-theme-navy font-bold text-lg flex items-center justify-center shadow-lg shadow-theme-light-blue/20 transition-all active:scale-95 hover:bg-[#52e8c6] disabled:opacity-50 disabled:scale-100 disabled:cursor-not-allowed"
          >
            {isLoading ? '进入中...' : '轻切跃入'}
          </button>
        </form>
      </div>
    </div>
  )
}
