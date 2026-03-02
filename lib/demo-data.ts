export const DEMO_USER_ID = 'demo-user-12345'
export const DEMO_USER_EMAIL = 'demo@pigtrack.farm'

// Mock data for demo mode
export const demoStats = {
  totalPigs: 47,
  activeSows: 12,
  activeBoars: 3,
  pregnantSows: 5,
  pendingTasks: 8,
  overdueTasks: 2,
}

export const demoPigs = [
  {
    id: 'pig-001',
    tag_number: 'P-001',
    name: 'Lady',
    pig_class: 'sow',
    breed: 'Landrace',
    date_of_birth: '2022-03-15',
    status: 'active',
    created_at: '2022-03-15T00:00:00Z',
  },
  {
    id: 'pig-002',
    tag_number: 'P-002',
    name: 'Molly',
    pig_class: 'sow',
    breed: 'Yorkshire',
    date_of_birth: '2022-05-20',
    status: 'active',
    created_at: '2022-05-20T00:00:00Z',
  },
  {
    id: 'pig-003',
    tag_number: 'P-003',
    name: 'Duke',
    pig_class: 'boar',
    breed: 'Duroc',
    date_of_birth: '2021-08-10',
    status: 'active',
    created_at: '2021-08-10T00:00:00Z',
  },
]

export const demoTasks = [
  {
    id: 'task-001',
    title: 'Vaccinate Sow P-001',
    description: 'Annual vaccination for lady',
    status: 'pending',
    due_date: new Date(Date.now() + 86400000).toISOString(),
    priority: 'high',
    pig_id: 'pig-001',
  },
  {
    id: 'task-002',
    title: 'Check breeding status',
    description: 'Check if Molly is ready for breeding',
    status: 'pending',
    due_date: new Date(Date.now() + 172800000).toISOString(),
    priority: 'medium',
    pig_id: 'pig-002',
  },
]

export const demoTeamMembers = [
  {
    id: 'user-001',
    email: 'manager@pigtrack.farm',
    full_name: 'John Manager',
    role: 'manager',
    is_active: true,
  },
  {
    id: 'user-002',
    email: 'vet@pigtrack.farm',
    full_name: 'Dr. Sarah Vet',
    role: 'vet',
    is_active: true,
  },
  {
    id: 'user-003',
    email: 'attendant@pigtrack.farm',
    full_name: 'Mike Attendant',
    role: 'employee',
    is_active: true,
  },
]
