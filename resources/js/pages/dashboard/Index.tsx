import { Head, usePage } from '@inertiajs/react';

import { ActivityFeed } from '../../components/dashboard/ActivityFeed';
import { DashboardHeader } from '../../components/dashboard/DashboardHeader';
import DashboardShell from '../../components/dashboard/DashboardShell';
import { GradeSummary } from '../../components/dashboard/GradeSummary';
import { QuickActions } from '../../components/dashboard/QuickActions';
import { ScheduleList } from '../../components/dashboard/ScheduleList';
import { StatGrid } from '../../components/dashboard/StatCard';
import { StudentSearch } from '../../components/dashboard/StudentSearch';
import { TodoList } from '../../components/dashboard/TodoList';
import type { DashboardData, SharedProps } from '../../types/dashboard';

export default function Dashboard({
    className,
    studentCount,
    stats,
    quickActions,
    todos,
    schedule,
    activities,
    students,
    subjects,
    belowStandard,
    standard,
}: DashboardData) {
    const user = usePage<SharedProps>().props.auth?.user;

    return (
        <>
            <Head title="Dashboard" />

            <DashboardShell search={<StudentSearch students={students} />}>
                <div className="space-y-6">
                    <DashboardHeader name={user?.name ?? 'Guru'} className={className} studentCount={studentCount} />

                    <StatGrid stats={stats} />

                    <section aria-labelledby="quick-actions-heading">
                        <h2
                            id="quick-actions-heading"
                            className="mb-3 text-[18px] leading-tight font-semibold text-[#17251F]"
                        >
                            Aksi cepat
                        </h2>
                        <QuickActions actions={quickActions} />
                    </section>

                    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
                        <div className="space-y-6">
                            <TodoList items={todos} />
                            <ScheduleList entries={schedule} />
                        </div>

                        <ActivityFeed items={activities} />
                    </div>

                    <GradeSummary subjects={subjects} belowStandard={belowStandard} standard={standard} />
                </div>
            </DashboardShell>
        </>
    );
}
