// // components/dashboard/DivisionPerformanceChart.tsx
// "use client";

// import React, { useState, useEffect } from "react";
// import {
//   BarChart,
//   Bar,
//   XAxis,
//   YAxis,
//   CartesianGrid,
//   Tooltip as RechartsTooltip,
//   ResponsiveContainer,
// } from "recharts";
// import { Chip, Tooltip, Avatar, Accordion, cn } from "@heroui/react";
// import {
//   Building2,
//   Trophy,
//   TrendingUp,
//   Star,
//   Crown,
//   Users,
//   Archive,
//   CheckCircle,
//   Info,
//   AlertCircle,
//   UserCheck,
//   Clock,
//   ChevronDown,
// } from "lucide-react";
// import type { DivisionPerformance } from "@/types/dashboard";

// interface DivisionPerformanceChartProps {
//   divisionStats: DivisionPerformance[];
// }

// const DivisionPerformanceChart: React.FC<DivisionPerformanceChartProps> = ({
//   divisionStats,
// }) => {
//   const [isLoading, setIsLoading] = useState(true);

//   useEffect(() => {
//     setIsLoading(false);
//   }, [divisionStats]);

//   // Vérifier si les données sont valides
//   if (isLoading) {
//     return (
//       <div className="bg-white dark:bg-zinc-900 shadow rounded-lg p-4 md:p-6">
//         <div className="flex items-center justify-between mb-4">
//           <div className="flex items-center gap-2">
//             <Building2 className="w-5 h-5 text-accent animate-pulse" />
//             <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
//               Performance des divisions
//             </h3>
//           </div>
//           <Chip color="accent" variant="soft" size="sm">
//             Chargement...
//           </Chip>
//         </div>
//         <div className="text-center py-12">
//           <Clock className="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600 animate-pulse" />
//           <p className="text-gray-500">Chargement des données...</p>
//         </div>
//       </div>
//     );
//   }

//   if (!divisionStats || divisionStats.length === 0) {
//     return (
//       <div className="bg-white dark:bg-zinc-900 shadow rounded-lg p-4 md:p-6">
//         <div className="flex items-center justify-between mb-4">
//           <div className="flex items-center gap-2">
//             <Building2 className="w-5 h-5 text-accent" />
//             <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
//               Performance des divisions
//             </h3>
//           </div>
//           <Chip color="accent" variant="soft" size="sm">
//             Aucune donnée
//           </Chip>
//         </div>
//         <div className="text-center py-12 text-gray-500">
//           <Building2 className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
//           <p>Aucune donnée de performance disponible</p>
//           <p className="text-xs mt-2 text-gray-400">
//             Les statistiques apparaîtront ici lorsqu'il y aura des missions
//           </p>
//         </div>
//       </div>
//     );
//   }

//   // Filtrer les divisions qui ont au moins un admin avec des clôtures
//   const divisionsWithData = divisionStats.filter(
//     (stat) => stat.topAdmin !== null && stat.topAdmin.closedCount > 0,
//   );

//   if (divisionsWithData.length === 0) {
//     return (
//       <div className="bg-white dark:bg-zinc-900 shadow rounded-lg p-4 md:p-6">
//         <div className="flex items-center justify-between mb-4">
//           <div className="flex items-center gap-2">
//             <Building2 className="w-5 h-5 text-accent" />
//             <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
//               Performance des divisions
//             </h3>
//           </div>
//           <Chip color="accent" variant="soft" size="sm">
//             En attente
//           </Chip>
//         </div>
//         <div className="text-center py-12 text-gray-500">
//           <AlertCircle className="w-16 h-16 mx-auto mb-4 text-yellow-500" />
//           <p>Aucune division avec des clôtures pour l'année sélectionnée</p>
//           <p className="text-xs mt-2 text-gray-400">
//             Changez d'année ou créez des missions clôturées
//           </p>
//         </div>
//       </div>
//     );
//   }

//   // Transformer les données pour le graphique
//   const divisionData = divisionsWithData
//     .map((stat) => ({
//       name: stat.divisionName || "Sans division",
//       closed: stat.closed || 0,
//       total: stat.total || 0,
//       rate: stat.total > 0 ? ((stat.closed / stat.total) * 100).toFixed(0) : 0,
//       topAdmin: stat.topAdmin,
//       topEmployees: stat.topEmployees || [],
//       divisionId: stat.divisionId,
//       adminClosedCount: stat.topAdmin?.closedCount || 0,
//     }))
//     .sort((a, b) => b.adminClosedCount - a.adminClosedCount)
//     .slice(0, 10);

//   const bestDivision = divisionData[0];
//   const totalClosedByAdmins = divisionData.reduce(
//     (sum, div) => sum + div.adminClosedCount,
//     0,
//   );
//   const maxClosedCount = Math.max(
//     ...divisionData.map((d) => d.adminClosedCount),
//     1,
//   );

//   // Fonction pour obtenir les initiales à partir du nom
//   const getInitials = (name: string) => {
//     return name
//       .split(' ')
//       .map(word => word[0])
//       .join('')
//       .toUpperCase()
//       .slice(0, 2);
//   };

//   return (
//     <div className="bg-white dark:bg-zinc-900 shadow rounded-lg p-4 md:p-6">
//       {/* En-tête */}
//       <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
//         <div className="flex items-center gap-2">
//           <Building2 className="w-5 h-5 text-accent" />
//           <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
//             Performance des divisions
//           </h3>
//         </div>
//         <div className="flex items-center gap-2">
//           <Tooltip delay={0}>
//             <Tooltip.Trigger aria-label="Info classement">
//               <div className="flex items-center gap-1 px-2 py-1 bg-gray-100 dark:bg-zinc-800 rounded-full cursor-help">
//                 <Info className="w-3 h-3 text-gray-500" />
//                 <span className="text-xs text-gray-500">
//                   Tri par clôtures Admin
//                 </span>
//               </div>
//             </Tooltip.Trigger>
//             <Tooltip.Content showArrow>
//               <Tooltip.Arrow />
//               <p>Classement basé sur le nombre de tickets clôturés par l'Admin de chaque division</p>
//             </Tooltip.Content>
//           </Tooltip>
//           <Chip color="accent" variant="soft" size="sm">
//             <Chip.Label>Top {divisionData.length}</Chip.Label>
//           </Chip>
//         </div>
//       </div>

//       {/* Légende explicative */}
//       <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
//         <div className="flex flex-col sm:flex-row gap-3 text-xs">
//           <div className="flex items-center gap-2">
//             <Crown className="w-4 h-4 text-purple-500" />
//             <span className="text-gray-700 dark:text-gray-300">
//               <strong className="font-semibold">Admin</strong> : Clôture les tickets
//             </span>
//           </div>
//           <div className="flex items-center gap-2">
//             <CheckCircle className="w-4 h-4 text-green-500" />
//             <span className="text-gray-700 dark:text-gray-300">
//               <strong className="font-semibold">Employé</strong> : Complète les tickets
//             </span>
//           </div>
//           <div className="flex items-center gap-2">
//             <Archive className="w-4 h-4 text-orange-500" />
//             <span className="text-gray-700 dark:text-gray-300">
//               <strong className="font-semibold">Total</strong> : Tickets créés
//             </span>
//           </div>
//         </div>
//       </div>

//       {/* Résumé des performances - Meilleur Admin */}
//       {bestDivision && bestDivision.topAdmin && (
//         <div className="mb-4 p-3 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-lg">
//           <div className="flex items-center justify-between flex-wrap gap-2">
//             <div className="flex items-center gap-2">
//               <Trophy className="w-5 h-5 text-yellow-500" />
//               <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
//                 Meilleur Admin
//               </span>
//             </div>
//             <Tooltip delay={0}>
//               <Tooltip.Trigger>
//                 <div className="text-lg font-bold text-purple-600 dark:text-purple-400">
//                   {bestDivision.topAdmin.closedCount} clôturés
//                 </div>
//               </Tooltip.Trigger>
//               <Tooltip.Content showArrow>
//                 <Tooltip.Arrow />
//                 <p>{bestDivision.topAdmin.closedCount} tickets clôturés</p>
//               </Tooltip.Content>
//             </Tooltip>
//           </div>
//           <div className="mt-2">
//             <div className="text-base font-semibold text-gray-900 dark:text-gray-100">
//               {bestDivision.topAdmin.fullName}
//             </div>
//             <div className="text-xs text-gray-500">
//               Division: {bestDivision.name}
//             </div>
//           </div>
//           {bestDivision.topEmployees && bestDivision.topEmployees.length > 0 && (
//             <div className="mt-3 pt-2 border-t border-purple-200 dark:border-purple-800/50">
//               <div className="flex items-center gap-2 flex-wrap">
//                 <Star className="w-3 h-3 text-yellow-500" />
//                 <span className="text-xs text-gray-600 dark:text-gray-400">
//                   Top employé:
//                 </span>
//                 <span className="text-xs font-medium text-gray-900 dark:text-gray-100">
//                   {bestDivision.topEmployees[0].fullName}
//                 </span>
//                 <span className="text-xs text-green-600 dark:text-green-400">
//                   ({bestDivision.topEmployees[0].completedCount} complétés)
//                 </span>
//               </div>
//             </div>
//           )}
//         </div>
//       )}

//       {/* Graphique à barres - Nombre de clôtures par Admin */}
//       <div className="mb-6">
//         <div className="flex items-center justify-between mb-3">
//           <div className="flex items-center gap-2">
//             <Crown className="w-4 h-4 text-purple-500" />
//             <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
//               Tickets clôturés par Admin
//             </span>
//           </div>
//           <span className="text-xs text-gray-500">
//             Total: {totalClosedByAdmins} clôtures
//           </span>
//         </div>
//         <div className="h-[320px]">
//           <ResponsiveContainer width="100%" height="100%">
//             <BarChart
//               data={divisionData}
//               layout="vertical"
//               margin={{ top: 5, right: 30, left: 110, bottom: 5 }}
//             >
//               <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-zinc-700" />
//               <XAxis
//                 type="number"
//                 label={{ value: 'Nombre de clôtures', position: 'insideBottom', offset: -5 }}
//                 className="text-xs"
//               />
//               <YAxis
//                 type="category"
//                 dataKey="name"
//                 width={110}
//                 tick={{ fontSize: 11 }}
//                 className="text-xs"
//               />
//               <RechartsTooltip
//                 formatter={(value, name) => {
//                   if (name === "Tickets clôturés") return [`${value} tickets`, name];
//                   return [value, name];
//                 }}
//                 contentStyle={{
//                   backgroundColor: "var(--background)",
//                   borderColor: "var(--border)",
//                   borderRadius: "8px",
//                 }}
//                 labelFormatter={(label) => {
//                   const division = divisionData.find((d) => d.name === label);
//                   return `${label}\n👑 Admin: ${division?.topAdmin?.fullName || "N/A"}`;
//                 }}
//               />
//               <Bar
//                 dataKey="adminClosedCount"
//                 fill="#8b5cf6"
//                 name="Tickets clôturés"
//                 radius={[0, 4, 4, 0]}
//               />
//             </BarChart>
//           </ResponsiveContainer>
//         </div>
//       </div>

//       {/* Accordion pour la liste des divisions */}
//       <div className="mt-6">
//         <div className="flex items-center justify-between mb-3">
//           <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
//             Classement des divisions
//           </h4>
//           <span className="text-xs text-gray-500">Clôtures / Total</span>
//         </div>

//         <Accordion className="w-full" variant="default">
//           {divisionData.map((division, index) => (
//             <Accordion.Item
//               key={division.divisionId}
//               className={cn(
//                 "group/item",
//                 "border border-gray-200 dark:border-zinc-800 rounded-lg",
//                 "bg-white dark:bg-zinc-900",
//                 "data-[open=true]:bg-purple-50/50 dark:data-[open=true]:bg-purple-900/10"
//               )}
//             >
//               <Accordion.Heading>
//                 <Accordion.Trigger className="hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors rounded-lg px-3 py-3">
//                   <div className="flex items-center gap-3 flex-1 min-w-0 w-full">
//                     <div className="w-8 text-center flex-shrink-0">
//                       {index === 0 && <Trophy className="w-5 h-5 text-yellow-500 mx-auto" />}
//                       {index === 1 && <Trophy className="w-5 h-5 text-gray-400 mx-auto" />}
//                       {index === 2 && <Trophy className="w-5 h-5 text-amber-600 mx-auto" />}
//                       {index > 2 && <span className="text-sm font-bold text-gray-400">{index + 1}</span>}
//                     </div>
//                     <Building2 className="w-4 h-4 text-gray-400 flex-shrink-0" />
//                     <div className="flex-1 min-w-0">
//                       <div className="flex items-center gap-2 flex-wrap">
//                         <span className="font-medium text-gray-900 dark:text-gray-100 truncate">
//                           {division.name}
//                         </span>
//                         <span className="text-xs text-gray-500 flex-shrink-0">
//                           {division.closed}/{division.total}
//                         </span>
//                         <Chip color="default" variant="soft" size="sm">
//                           <Chip.Label>Taux: {division.rate}%</Chip.Label>
//                         </Chip>
//                       </div>
//                       {division.topAdmin && (
//                         <div className="flex items-center gap-1 mt-1">
//                           <Crown className="w-3 h-3 text-purple-500" />
//                           <span className="text-xs text-gray-500 truncate">
//                             Admin: {division.topAdmin.fullName}
//                           </span>
//                           <span className="text-xs font-semibold text-purple-600 flex-shrink-0">
//                             ({division.topAdmin.closedCount})
//                           </span>
//                         </div>
//                       )}
//                     </div>
//                     <div className="flex items-center gap-2 flex-shrink-0">
//                       <div className="w-16 h-1.5 bg-gray-200 dark:bg-zinc-700 rounded-full overflow-hidden">
//                         <div
//                           className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full transition-all duration-300"
//                           style={{ width: `${(division.adminClosedCount / maxClosedCount) * 100}%` }}
//                         />
//                       </div>
//                       <ChevronDown className="w-4 h-4 text-gray-400 transition-transform duration-200 group-data-[open=true]:rotate-180" />
//                     </div>
//                   </div>
//                 </Accordion.Trigger>
//               </Accordion.Heading>

//               <Accordion.Panel>
//                 <Accordion.Body className="p-4 bg-gray-50 dark:bg-zinc-800/50 border-t border-gray-200 dark:border-zinc-800">
//                   {/* Admin de la division */}
//                   {division.topAdmin && (
//                     <div className="mb-4">
//                       <div className="flex items-center gap-2 mb-3">
//                         <div className="p-1 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
//                           <Crown className="w-4 h-4 text-purple-500" />
//                         </div>
//                         <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
//                           Admin responsable
//                         </span>
//                       </div>
//                       <div className="flex items-start gap-3 p-3 bg-white dark:bg-zinc-900 rounded-lg border border-gray-100 dark:border-zinc-700">
//                         <Avatar>
//                           <Avatar.Fallback>
//                             {getInitials(division.topAdmin.fullName)}
//                           </Avatar.Fallback>
//                         </Avatar>
//                         <div className="flex-1">
//                           <div className="flex items-center gap-2 flex-wrap">
//                             <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
//                               {division.topAdmin.fullName}
//                             </span>
//                             <Chip color="success" variant="soft" size="sm">
//                               <Chip.Label>Admin</Chip.Label>
//                             </Chip>
//                           </div>
//                           <div className="text-xs text-gray-500 mt-0.5 break-all">
//                             {division.topAdmin.email}
//                           </div>
//                           <div className="flex items-center gap-4 mt-2 flex-wrap">
//                             <div className="flex items-center gap-1">
//                               <Archive className="w-3 h-3 text-purple-500" />
//                               <span className="text-xs text-gray-600 dark:text-gray-400">
//                                 Clôturés:
//                               </span>
//                               <span className="text-xs font-semibold text-purple-600">
//                                 {division.topAdmin.closedCount}
//                               </span>
//                             </div>
//                             <div className="flex items-center gap-1">
//                               <Building2 className="w-3 h-3 text-gray-400" />
//                               <span className="text-xs text-gray-600 dark:text-gray-400">
//                                 Contribution:
//                               </span>
//                               <span className="text-xs font-semibold">
//                                 {division.total > 0
//                                   ? Math.round((division.topAdmin.closedCount / division.total) * 100)
//                                   : 0}%
//                               </span>
//                             </div>
//                           </div>
//                         </div>
//                       </div>
//                     </div>
//                   )}

//                   {/* Top Employés de la division */}
//                   {division.topEmployees && division.topEmployees.length > 0 && (
//                     <div>
//                       <div className="flex items-center gap-2 mb-3">
//                         <div className="p-1 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
//                           <Users className="w-4 h-4 text-blue-500" />
//                         </div>
//                         <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
//                           Top Employés
//                         </span>
//                         <span className="text-xs text-gray-400">
//                           ({division.topEmployees.length} meilleurs)
//                         </span>
//                       </div>
//                       <div className="space-y-2">
//                         {division.topEmployees.map((employee, idx) => (
//                           <div
//                             key={employee.id}
//                             className="flex items-start gap-3 p-2 bg-white dark:bg-zinc-900 rounded-lg border border-gray-100 dark:border-zinc-700"
//                           >
//                             <div className="w-6 text-center flex-shrink-0">
//                               {idx === 0 && <Trophy className="w-4 h-4 text-yellow-500 mx-auto" />}
//                               {idx === 1 && <Star className="w-4 h-4 text-gray-400 mx-auto" />}
//                               {idx === 2 && <Star className="w-4 h-4 text-amber-600 mx-auto" />}
//                               {idx > 2 && <span className="text-xs text-gray-400">{idx + 1}</span>}
//                             </div>
//                             <Tooltip delay={0}>
//                               <Tooltip.Trigger>
//                                 <Avatar size="sm">
//                                   <Avatar.Fallback>
//                                     {getInitials(employee.fullName)}
//                                   </Avatar.Fallback>
//                                 </Avatar>
//                               </Tooltip.Trigger>
//                               <Tooltip.Content showArrow>
//                                 <Tooltip.Arrow />
//                                 <div className="flex flex-col gap-0 py-1">
//                                   <p className="font-semibold text-sm">{employee.fullName}</p>
//                                   <p className="text-xs text-gray-500">{employee.email}</p>
//                                 </div>
//                               </Tooltip.Content>
//                             </Tooltip>
//                             <div className="flex-1 min-w-0">
//                               <div className="flex items-center gap-2 flex-wrap">
//                                 <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
//                                   {employee.fullName}
//                                 </span>
//                                 <Chip color="accent" variant="soft" size="sm">
//                                   <Chip.Label>Employé</Chip.Label>
//                                 </Chip>
//                               </div>
//                               <div className="text-xs text-gray-500 mt-0.5 truncate">
//                                 {employee.email}
//                               </div>
//                               <div className="flex items-center gap-2 mt-1">
//                                 <CheckCircle className="w-3 h-3 text-green-500" />
//                                 <span className="text-xs text-gray-600 dark:text-gray-400">
//                                   Tickets complétés: {employee.completedCount}
//                                 </span>
//                               </div>
//                             </div>
//                           </div>
//                         ))}
//                       </div>
//                     </div>
//                   )}

//                   {/* Message si aucun employé */}
//                   {(!division.topAdmin ||
//                     !division.topEmployees ||
//                     division.topEmployees.length === 0) && (
//                     <div className="text-center py-6">
//                       <UserCheck className="w-8 h-8 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
//                       <p className="text-sm text-gray-500">
//                         {!division.topAdmin && "Aucun admin assigné à cette division"}
//                         {!division.topAdmin && (!division.topEmployees || division.topEmployees.length === 0) && " et "}
//                         {(!division.topEmployees || division.topEmployees.length === 0) &&
//                           "Aucun employé actif"}
//                       </p>
//                     </div>
//                   )}
//                 </Accordion.Body>
//               </Accordion.Panel>
//             </Accordion.Item>
//           ))}
//         </Accordion>
//       </div>

//       {/* Statistiques globales */}
//       <div className="mt-6 pt-4 border-t border-gray-200 dark:border-zinc-800">
//         <div className="grid grid-cols-2 gap-4">
//           <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
//             <div className="flex items-center gap-2">
//               <Crown className="w-4 h-4 text-purple-500" />
//               <span className="text-sm text-gray-600 dark:text-gray-400">
//                 Total clôtures Admins
//               </span>
//             </div>
//             <div className="text-2xl font-bold text-purple-600 mt-1">
//               {totalClosedByAdmins}
//             </div>
//           </div>
//           <div className="p-3 bg-gray-50 dark:bg-zinc-800/50 rounded-lg">
//             <div className="flex items-center gap-2">
//               <TrendingUp className="w-4 h-4 text-gray-500" />
//               <span className="text-sm text-gray-600 dark:text-gray-400">
//                 Moyenne par division
//               </span>
//             </div>
//             <div className="text-2xl font-bold text-gray-700 dark:text-gray-300 mt-1">
//               {(totalClosedByAdmins / (divisionData.length || 1)).toFixed(1)}
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default DivisionPerformanceChart;