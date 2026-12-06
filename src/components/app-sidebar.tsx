import { Link } from '@tanstack/react-router'
import { NavMain } from '@/components/nav-main'
import { NavUser } from '@/components/nav-user'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar'
import { UsersIcon, WavesIcon } from 'lucide-react'

export function AppSidebar({
  user,
  activePath,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  user: { name: string; email: string }
  activePath?: string
}) {
  const navMain = [
    {
      title: 'Utilizadores',
      url: '/admin/utilizadores',
      icon: <UsersIcon />,
      isActive: activePath === '/admin/utilizadores' || activePath === '/admin',
    },
  ]

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="Escola Aquática"
              render={<Link to="/admin/utilizadores" />}
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <WavesIcon className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">Escola Aquática</span>
                <span className="truncate text-xs">Painel admin</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navMain} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
