import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser, logout, fetchMyTrips, createTrip, joinTripByCode } from '../services/supabase'

export default function Dashboard() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [trips, setTrips] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const currentUser = getCurrentUser()
    if (!currentUser) {
      navigate('/')
    } else {
      setUser(currentUser)
      loadTrips(currentUser.id)
    }
  }, [navigate])

  const loadTrips = async (userId) => {
    setIsLoading(true)
    try {
      const data = await fetchMyTrips(userId)
      setTrips(data)
    } catch (error) {
      console.error('加载旅行失败', error)
      alert('加载云端账本失败，请确认数据库状态已通。')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateTrip = async () => {
    const title = window.prompt('为此行起个名字（例如：3月西雅图之旅）：')
    if (!title || !title.trim()) return
    
    try {
      await createTrip(title, user.id)
      loadTrips(user.id)
    } catch (e) {
      alert('创建失败：' + e.message)
    }
  }

  const handleJoinTrip = async () => {
    const code = window.prompt('请输入朋友分享的 6 位邀请码（大写）：')
    if (!code || !code.trim()) return
    
    try {
      await joinTripByCode(code.trim().toUpperCase(), user.id)
      alert('加入成功！')
      loadTrips(user.id)
    } catch (e) {
      alert('加入失败：' + e.message)
    }
  }

  const handleLogout = () => {
    if (window.confirm('您确定要退出当前账号返回首页吗？')) {
      logout()
      navigate('/')
    }
  }

  if (!user) return null

  return (
    <div className="min-h-screen bg-theme-navy flex flex-col font-sans p-6 md:p-12 lg:p-24 selection:bg-theme-light-blue selection:text-theme-navy">
      {/* 极简 Header */}
      <header className="flex justify-between items-end mb-12">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2 md:text-4xl">我的旅行</h1>
          <p className="text-theme-text-muted text-sm md:text-base">欢迎回来, 独一无二的 {user.nickname}</p>
        </div>
        <button 
          onClick={handleLogout}
          className="w-12 h-12 rounded-full bg-theme-surface border border-theme-light-blue/50 flex items-center justify-center shadow-lg hover:border-theme-light-blue transition-colors group relative"
          title="退出登录"
        >
          <span className="text-theme-light-blue font-bold text-sm text-[10px] uppercase truncate px-1">{user.nickname.substring(0, 3)}</span>
          <div className="absolute -bottom-8 bg-black/80 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50">
            退出当前小号
          </div>
        </button>
      </header>

      {/* 旅行卡片流区结构 - 响应式处理 */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 relative">
        {isLoading && (
           <div className="absolute inset-0 flex items-center justify-center bg-theme-navy/50 backdrop-blur-sm z-10">
              <span className="text-theme-light-blue animate-pulse">与云端账本同步中...</span>
           </div>
        )}
        
        {!isLoading && trips.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-20">
            <p className="text-theme-text-muted">当前账号暂无任何账本，快去创建或加入一个吧</p>
          </div>
        ) : (
          trips.map(trip => (
            <div 
              key={trip.id} 
              className="bg-theme-surface rounded-2xl p-6 shadow-md hover:shadow-xl hover:shadow-black/20 hover:-translate-y-1 transition-all cursor-pointer group border border-transparent hover:border-theme-surface"
              onClick={() => navigate(`/trip/${trip.id}`)}
              title="点击进入查看流水详情"
            >
              <div className="flex justify-between items-start mb-6">
                <h3 className="text-xl font-bold text-theme-text-main group-hover:text-theme-light-blue transition-colors">{trip.title}</h3>
                {trip.role === 'owner' && (
                  <span className="text-[10px] px-2.5 py-1 rounded-full bg-theme-light-blue/10 text-theme-light-blue border border-theme-light-blue/30 whitespace-nowrap">
                    Owner
                  </span>
                )}
              </div>
              
              <div className="flex justify-between items-center text-sm text-theme-text-muted pt-4 border-t border-theme-navy">
                <span>📅 {trip.date}</span>
                <span>🎟️ 邀请码: <span className="font-mono text-theme-light-blue/80 select-all">{trip.inviteCode}</span></span>
              </div>
            </div>
          ))
        )}
      </main>

      {/* 底部操作区 */}
      <footer className="mt-12 flex flex-col md:flex-row gap-4">
        <button 
          onClick={handleCreateTrip}
          className="w-full md:w-auto md:flex-1 h-14 rounded-xl bg-theme-light-blue text-theme-navy font-bold text-lg flex items-center justify-center shadow-lg hover:bg-[#52e8c6] transition-colors active:scale-95"
        >
          + 创建新旅行
        </button>
        <button 
          onClick={handleJoinTrip}
          className="w-full md:w-auto md:flex-1 h-14 rounded-xl bg-transparent text-theme-light-blue border border-theme-light-blue font-bold text-lg flex items-center justify-center hover:bg-theme-light-blue/10 transition-colors active:scale-95"
        >
          根据邀请码加入
        </button>
      </footer>
    </div>
  )
}
