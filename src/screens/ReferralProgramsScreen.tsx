import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { ProgramPage, ProgramState, ProgramTabs, useProgramResource } from '../components/programs/ProgramUi';
import { readOverview, readPolicies } from '../features/referral-management';
import { vietnamMonth } from '../features/affiliate-management';
import { ReferralManagementOverview } from '../components/referral-management/ReferralManagementOverview';
import { ReferralLeaderboardPanel } from '../components/referral-management/ReferralLeaderboardPanel';
import { ReferralGrantsPanel } from '../components/referral-management/ReferralGrantsPanel';
import { ReferralPolicySettings } from '../components/referral-management/ReferralPolicySettings';

const tabs = [{ key: 'overview', label: 'Tổng quan' }, { key: 'leaderboard', label: 'Bảng xếp hạng' }, { key: 'grants', label: 'Trao thưởng' }, { key: 'policies', label: 'Chính sách thưởng' }];
export default function ReferralProgramsScreen() {
  const [tab, setTab] = useState('overview'); const [year, setYear] = useState(Number(vietnamMonth().slice(0, 4))); const [revision, setRevision] = useState(0);
  const refresh = () => setRevision(value => value + 1);
  const overview = useProgramResource(tab === 'overview' ? `/admin/referral-management/overview?year=${year}` : null, readOverview, revision);
  const policies = useProgramResource(tab === 'policies' ? '/admin/referral-management/policies' : null, readPolicies, revision);
  return <ProgramPage showsVerticalScrollIndicator={false} title="Giới thiệu bạn bè" subtitle="Quản lý chính sách, hoạt động giới thiệu và trao thưởng toàn hệ thống.">
    <ProgramTabs items={tabs} value={tab} onChange={setTab} />
    {tab === 'overview' && <View style={{ gap: 12 }}><ProgramState loading={overview.loading} error={overview.error} retry={refresh} />{!overview.error && <ReferralManagementOverview data={overview.data} year={year} onYear={setYear} onPolicies={() => setTab('policies')} />}</View>}
    {tab === 'leaderboard' && <ReferralLeaderboardPanel onDetail={(id, month, selectedYear) => router.push({ pathname: '/referrals/[id]', params: { id, month, year: selectedYear } })} />}
    {tab === 'grants' && <ReferralGrantsPanel />}
    {tab === 'policies' && <View style={{ gap: 12 }}><ProgramState loading={policies.loading} error={policies.error} retry={refresh} />{policies.data && <ReferralPolicySettings policies={policies.data} onChanged={refresh} />}</View>}
  </ProgramPage>;
}
