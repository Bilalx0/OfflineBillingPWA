// ============================================================
// Dashboard - Main landing page
// Shows key business metrics at a glance
// ============================================================

import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend
} from 'recharts';
import type {
    ValueType,
    NameType,
} from 'recharts/types/component/DefaultTooltipContent';
import {
    HiOutlineCurrencyRupee,
    HiOutlineChartBar,
    HiOutlineSparkles,
    HiOutlineClipboardDocumentList,
    HiOutlineExclamationTriangle,
    HiOutlineDocumentText,
    HiOutlineCube,
    HiOutlineBanknotes,
    HiOutlineArrowPath
} from 'react-icons/hi2';
import { useDashboardStats, getPeriodStats, type PeriodStats } from '@/hooks/useDashboardStats';
import { formatPKR } from '@/utils/currency';
import { daysAgoISO, todayISO } from '@/utils/date';

export default function Dashboard() {
    const { stats, last7Days, loading, refreshStats } = useDashboardStats();

    // Date range picker state
    const [fromDate, setFromDate] = useState(daysAgoISO(29)); // last 30 days
    const [toDate, setToDate] = useState(todayISO());
    const [periodStats, setPeriodStats] = useState<PeriodStats | null>(null);
    const [loadingPeriod, setLoadingPeriod] = useState(false);

    const handleGenerateReport = async () => {
        setLoadingPeriod(true);
        const result = await getPeriodStats(fromDate, toDate);
        setPeriodStats(result);
        setLoadingPeriod(false);
    };

    // Stat cards data
    const cards = [
        {
            title: "Today's Sales",
            value: formatPKR(stats.todaySales),
            icon: HiOutlineCurrencyRupee,
            color: 'bg-blue-500',
            subtitle: 'Total billed today'
        },
        {
            title: "This Month's Sales",
            value: formatPKR(stats.monthSales),
            icon: HiOutlineChartBar,
            color: 'bg-green-500',
            subtitle: 'Total this month'
        },
        {
            title: "This Month's Profit",
            value: formatPKR(stats.monthProfit),
            icon: HiOutlineSparkles,
            color: 'bg-purple-500',
            subtitle: 'Net profit this month'
        },
        {
            title: 'Total Udhaar',
            value: formatPKR(stats.totalUdhaar),
            icon: HiOutlineClipboardDocumentList,
            color: 'bg-orange-500',
            subtitle: 'Outstanding balance',
            link: '/customers'
        },
        {
            title: 'Low Stock Items',
            value: stats.lowStockCount.toString(),
            icon: HiOutlineExclamationTriangle,
            color: 'bg-red-500',
            subtitle: 'Need restocking',
            link: '/inventory'
        }
    ];

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="text-center">
                    <div className="animate-spin text-4xl mb-4">⏳</div>
                    <p className="text-gray-500">Loading dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
                    <p className="text-gray-500 mt-1">
                        {new Date().toLocaleDateString('en-GB', {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                        })}
                    </p>
                </div>
                <button
                    onClick={refreshStats}
                    className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                >
                    <HiOutlineArrowPath className="w-5 h-5" />
                    Refresh
                </button>
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {cards.map((card) => {
                    const Icon = card.icon;
                    const content = (
                        <div className="bg-white rounded-xl shadow-sm p-5 hover:shadow-md transition-shadow">
                            <div className="flex items-start justify-between mb-3">
                                <div className={`${card.color} w-12 h-12 rounded-lg flex items-center justify-center text-white`}>
                                    <Icon className="w-6 h-6" />
                                </div>
                            </div>
                            <h3 className="text-sm text-gray-500 font-medium">{card.title}</h3>
                            <p className="text-2xl font-bold text-gray-800 mt-1">{card.value}</p>
                            <p className="text-xs text-gray-400 mt-1">{card.subtitle}</p>
                        </div>
                    );

                    return card.link ? (
                        <Link key={card.title} to={card.link} className="block">
                            {content}
                        </Link>
                    ) : (
                        <div key={card.title}>{content}</div>
                    );
                })}
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* 7-Day Sales Chart */}
                <div className="lg:col-span-2 bg-white rounded-xl shadow-sm p-6">
                    <h2 className="text-lg font-bold text-gray-800 mb-4">Last 7 Days</h2>
                    <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={last7Days}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis dataKey="label" stroke="#6b7280" />
                                <YAxis stroke="#6b7280" />
                               <Tooltip
    formatter={(value) => {
        if (typeof value === 'number') {
            return formatPKR(value);
        }

        return String(value ?? '');
    }}
/>
                                <Legend />
                                <Bar dataKey="sales" name="Sales" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="profit" name="Profit" fill="#10b981" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Quick Actions */}
                <Link
                    to="/new-bill"
                    className="flex items-center gap-3 p-4 bg-primary-50 hover:bg-primary-100 rounded-lg transition-colors"
                >
                    <div className="bg-primary-500 w-10 h-10 rounded-lg flex items-center justify-center text-white">
                        <HiOutlineDocumentText className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="font-semibold text-primary-900">Create New Bill</p>
                        <p className="text-xs text-primary-700">Start billing a customer</p>
                    </div>
                </Link>
                <Link
                    to="/inventory"
                    className="flex items-center gap-3 p-4 bg-green-50 hover:bg-green-100 rounded-lg transition-colors"
                >
                    <div className="bg-green-500 w-10 h-10 rounded-lg flex items-center justify-center text-white">
                        <HiOutlineCube className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="font-semibold text-green-900">Add Stock</p>
                        <p className="text-xs text-green-700">Restock products</p>
                    </div>
                </Link>
                <Link
                    to="/customers"
                    className="flex items-center gap-3 p-4 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors"
                >
                    <div className="bg-orange-500 w-10 h-10 rounded-lg flex items-center justify-center text-white">
                        <HiOutlineBanknotes className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="font-semibold text-orange-900">Collect Udhaar</p>
                        <p className="text-xs text-orange-700">Record customer payments</p>
                    </div>
                </Link>
            </div>

            {/* Custom Date Range Report */}
            <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="text-lg font-bold text-gray-800 mb-4">Custom Period Report</h2>
                <div className="flex flex-wrap items-end gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">From</label>
                        <input
                            type="date"
                            value={fromDate}
                            onChange={(e) => setFromDate(e.target.value)}
                            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">To</label>
                        <input
                            type="date"
                            value={toDate}
                            onChange={(e) => setToDate(e.target.value)}
                            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                    </div>
                    <button
                        onClick={handleGenerateReport}
                        disabled={loadingPeriod}
                        className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
                    >
                        {loadingPeriod ? 'Calculating...' : 'Generate Report'}
                    </button>
                </div>

                {periodStats && (
                    <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-blue-50 rounded-lg p-4">
                            <p className="text-sm text-blue-700">Total Sales</p>
                            <p className="text-2xl font-bold text-blue-900">
                                {formatPKR(periodStats.sales)}
                            </p>
                        </div>
                        <div className="bg-green-50 rounded-lg p-4">
                            <p className="text-sm text-green-700">Total Profit</p>
                            <p className="text-2xl font-bold text-green-900">
                                {formatPKR(periodStats.profit)}
                            </p>
                        </div>
                        <div className="bg-purple-50 rounded-lg p-4">
                            <p className="text-sm text-purple-700">Total Bills</p>
                            <p className="text-2xl font-bold text-purple-900">
                                {periodStats.billsCount}
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}