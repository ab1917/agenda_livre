import { Edit, UserX, Star, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Professional } from '@/types/professional';

interface ProfessionalCardProps {
  member: Professional;
  onEdit: (member: Professional) => void;
  onDeactivate: (member: Professional) => void;
}

export function ProfessionalCard({ member, onEdit, onDeactivate }: ProfessionalCardProps) {
  const displayName = member.display_name || member.name;
  const initials = member.name?.substring(0, 2).toUpperCase() || 'PR';
  const isAdmin = member.role === 'admin';
  const avatarSrc = member.avatar_url || member.photo_url;

  return (
    <div className="group relative overflow-hidden rounded-3xl bg-white dark:bg-gray-800 p-6 w-full shadow-[12px_12px_24px_rgba(0,0,0,0.10),-12px_-12px_24px_rgba(255,255,255,0.9)] dark:shadow-[12px_12px_24px_rgba(0,0,0,0.3),-12px_-12px_24px_rgba(255,255,255,0.05)] transition-all duration-500 hover:shadow-[20px_20px_40px_rgba(0,0,0,0.15),-20px_-20px_40px_rgba(255,255,255,1)] dark:hover:shadow-[20px_20px_40px_rgba(0,0,0,0.4),-20px_-20px_40px_rgba(255,255,255,0.1)] hover:scale-[1.03] hover:-translate-y-1">

      {/* Badge de role (admin/staff) */}
      <div className="absolute right-4 top-4 z-10">
        {isAdmin ? (
          <div className="rounded-full bg-blue-500 dark:bg-blue-600 p-1.5 shadow-[2px_2px_4px_rgba(0,0,0,0.1)] transition-all duration-300 group-hover:scale-110 group-hover:rotate-12 group-hover:shadow-[0_0_15px_rgba(59,130,246,0.5)]">
            <Star className="h-3 w-3 fill-white text-white" />
          </div>
        ) : (
          <div className="rounded-full bg-gray-400 dark:bg-gray-500 p-1.5 shadow-[2px_2px_4px_rgba(0,0,0,0.1)] transition-all duration-300 group-hover:scale-110">
            <Shield className="h-3 w-3 text-white" />
          </div>
        )}
      </div>

      {/* Status indicator */}
      <div className="absolute right-4 top-12 z-10">
        <div className="relative">
          <div className="h-2.5 w-2.5 rounded-full border-2 border-white dark:border-gray-800 bg-green-500 group-hover:shadow-[0_0_12px_rgba(34,197,94,0.6)] transition-all duration-300 group-hover:scale-125" />
          <div className="absolute inset-0 h-2.5 w-2.5 rounded-full bg-green-500 animate-ping opacity-30" />
        </div>
      </div>

      {/* Avatar */}
      <div className="mb-4 flex justify-center relative z-10">
        <div className="relative">
          <div className="h-24 w-24 overflow-hidden rounded-full bg-white dark:bg-gray-700 p-1 shadow-[inset_6px_6px_12px_rgba(0,0,0,0.08),inset_-6px_-6px_12px_rgba(255,255,255,0.9)] dark:shadow-[inset_6px_6px_12px_rgba(0,0,0,0.3),inset_-6px_-6px_12px_rgba(255,255,255,0.05)] transition-all duration-500 group-hover:scale-110">
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={displayName}
                className="h-full w-full rounded-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="h-full w-full rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center">
                <span className="text-white font-bold text-xl">{initials}</span>
              </div>
            )}
          </div>
          {/* Glowing ring on hover */}
          <div className="absolute inset-0 rounded-full border-2 border-blue-400 dark:border-blue-500 opacity-0 group-hover:opacity-100 transition-all duration-500" />
        </div>
      </div>

      {/* Info */}
      <div className="text-center relative z-10 transition-transform duration-300 group-hover:-translate-y-1">
        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 transition-colors duration-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
          {displayName}
        </h3>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 transition-colors duration-300 group-hover:text-gray-700 dark:group-hover:text-gray-300">
          {isAdmin ? 'Administrador' : 'Profissional'}
        </p>
        {member.bio && (
          <p className="mt-1.5 text-xs text-gray-400 dark:text-gray-500 line-clamp-2 transition-all duration-300 group-hover:text-gray-600 dark:group-hover:text-gray-400">
            {member.bio}
          </p>
        )}
        {member.phone && (
          <p className="mt-1 text-xs text-gray-400 dark:text-gray-500 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors duration-300">
            {member.phone}
          </p>
        )}
      </div>

      {/* Tag de role */}
      <div className="mt-3 flex justify-center relative z-10">
        <span className={cn(
          "inline-block rounded-full px-3 py-1 text-xs font-medium shadow-[2px_2px_4px_rgba(0,0,0,0.05),-2px_-2px_4px_rgba(255,255,255,0.8)] dark:shadow-[2px_2px_4px_rgba(0,0,0,0.2),-2px_-2px_4px_rgba(255,255,255,0.05)] transition-all duration-300 group-hover:scale-105",
          isAdmin
            ? "bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 group-hover:bg-blue-50 dark:group-hover:bg-blue-900/30 group-hover:shadow-[0_0_10px_rgba(59,130,246,0.3)]"
            : "bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 group-hover:bg-gray-50 dark:group-hover:bg-gray-600"
        )}>
          {isAdmin ? 'Admin' : 'Staff'}
        </span>
      </div>

      {/* Botões de ação */}
      <div className="mt-5 flex gap-2 relative z-10">
        <button
          onClick={() => onEdit(member)}
          className="flex-1 rounded-full bg-white dark:bg-gray-700 py-3 text-sm font-medium text-blue-600 dark:text-blue-400 shadow-[6px_6px_12px_rgba(0,0,0,0.08),-6px_-6px_12px_rgba(255,255,255,0.9)] dark:shadow-[6px_6px_12px_rgba(0,0,0,0.2),-6px_-6px_12px_rgba(255,255,255,0.05)] transition-all duration-300 hover:shadow-[2px_2px_4px_rgba(0,0,0,0.05),-2px_-2px_4px_rgba(255,255,255,0.8)] hover:scale-95 active:scale-90 group-hover:bg-blue-50 dark:group-hover:bg-blue-900/30 flex items-center justify-center gap-1.5"
          title="Editar profissional"
        >
          <Edit className="h-4 w-4 transition-transform duration-300 hover:scale-110" />
          <span className="text-xs">Editar</span>
        </button>

        {!isAdmin && (
          <button
            onClick={() => onDeactivate(member)}
            className="rounded-full bg-white dark:bg-gray-700 px-4 py-3 text-sm font-medium text-red-500 dark:text-red-400 shadow-[6px_6px_12px_rgba(0,0,0,0.08),-6px_-6px_12px_rgba(255,255,255,0.9)] dark:shadow-[6px_6px_12px_rgba(0,0,0,0.2),-6px_-6px_12px_rgba(255,255,255,0.05)] transition-all duration-300 hover:shadow-[2px_2px_4px_rgba(0,0,0,0.05),-2px_-2px_4px_rgba(255,255,255,0.8)] hover:scale-95 active:scale-90 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center justify-center"
            title="Desativar profissional"
          >
            <UserX className="h-4 w-4 transition-transform duration-300 hover:scale-110" />
          </button>
        )}
      </div>

      {/* Animated border on hover */}
      <div className="absolute inset-0 rounded-3xl border border-blue-200 dark:border-blue-700 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
    </div>
  );
}
