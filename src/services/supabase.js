import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://mock.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mock'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// ================= Auth / User =================
export const loginWithNickname = async (nickname) => {
  // 查询是否已有此昵称 (真实产品中同名处理可能更复杂，此处就取第一个)
  let { data: users, error: searchError } = await supabase
    .from('users')
    .select('*')
    .eq('nickname', nickname)
    
  let user = users && users.length > 0 ? users[0] : null
  
  if (!user) {
    // 没查到则新建
    const { data: newUser, error: insertError } = await supabase
      .from('users')
      .insert([{ nickname }])
      .select()
      .single()
      
    if (insertError) throw insertError
    user = newUser
  }
  
  localStorage.setItem('user', JSON.stringify({ id: user.id, nickname: user.nickname }))
  return user
}

export const getCurrentUser = () => {
  const userStr = localStorage.getItem('user')
  return userStr ? JSON.parse(userStr) : null
}

export const logout = () => {
  localStorage.removeItem('user')
}

// ================= Dashboard APIs =================
export const fetchMyTrips = async (userId) => {
  // 通过 trip_members 查找到当前用户参与的所有 trips
  const { data, error } = await supabase
    .from('trip_members')
    .select(`
      role,
      joined_at,
      trip:trips(id, title, created_by, created_at, invite_code)
    `)
    .eq('user_id', userId)
    .order('joined_at', { ascending: false })
    
  if (error) throw error
  
  return data.map(item => ({
    id: item.trip.id,
    title: item.trip.title,
    role: item.role,
    inviteCode: item.trip.invite_code,
    date: new Date(item.trip.created_at).toLocaleDateString(),
    // member count 此处为了简便省略一次 join 计数，前端暂时不强依赖真实人数
    members: '?' 
  }))
}

export const createTrip = async (title, userId) => {
  const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase()
  
  const { data: trip, error: tripError } = await supabase
    .from('trips')
    .insert([{ title, invite_code: inviteCode, created_by: userId }])
    .select()
    .single()
    
  if (tripError) throw tripError
  
  const { error: memberError } = await supabase
    .from('trip_members')
    .insert([{ trip_id: trip.id, user_id: userId, role: 'owner' }])
    
  if (memberError) throw memberError
  return trip
}

export const joinTripByCode = async (inviteCode, userId) => {
  const { data: trip, error: findError } = await supabase
    .from('trips')
    .select('id')
    .eq('invite_code', inviteCode.trim().toUpperCase())
    .single()
    
  if (findError || !trip) throw new Error('找不到该邀请码对应的旅行')
  
  const { error: joinError } = await supabase
    .from('trip_members')
    .insert([{ trip_id: trip.id, user_id: userId, role: 'member' }])
    
  // error.code '23505' 是 unique constraint violation (已经加入过)
  if (joinError && joinError.code !== '23505') throw joinError 
  return trip.id
}

// ================= Trip & Expense APIs =================
export const fetchTripDetail = async (tripId) => {
  // 查群成员
  const { data: members, error: memErr } = await supabase
    .from('trip_members')
    .select('user_id, users(nickname)')
    .eq('trip_id', tripId)
    
  if (memErr) throw memErr
  
  const formattedMembers = members.map(m => ({ id: m.user_id, name: m.users.nickname }))
  
  // 查开支
  const { data: expensesData, error: expErr } = await supabase
    .from('expenses')
    .select(`
      id, title, amount, currency, created_at, paid_by,
      users(nickname),
      expense_splits(user_id, amount_owed, users(nickname))
    `)
    .eq('trip_id', tripId)
    .order('created_at', { ascending: true })
    
  if (expErr) throw expErr
  
  const formattedExpenses = expensesData.map(e => ({
    id: e.id,
    title: e.title,
    amount: e.amount,
    currency: e.currency,
    date: new Date(e.created_at).toLocaleDateString(),
    paidBy: e.paid_by,
    paidByName: e.users.nickname,
    splits: e.expense_splits.map(s => ({
      userId: s.user_id,
      userName: s.users.nickname,
      amount: s.amount_owed
    }))
  }))
  
  return { members: formattedMembers, expenses: formattedExpenses }
}

export const addExpenseWithSplits = async (tripId, title, amount, currency, paidBy, participantUserIds) => {
  // 1. 新建 expense
  const { data: exp, error: expErr } = await supabase
    .from('expenses')
    .insert([{ trip_id: tripId, title, amount, currency, paid_by: paidBy }])
    .select()
    .single()
    
  if (expErr) throw expErr
  
  // 2. 均分账单：构建 splits 数组
  const splitAmount = amount / participantUserIds.length
  const splits = participantUserIds.map(uid => ({
    expense_id: exp.id,
    user_id: uid,
    amount_owed: splitAmount
  }))
  
  const { error: splitErr } = await supabase
    .from('expense_splits')
    .insert(splits)
    
  if (splitErr) throw splitErr
  
  return true
}
