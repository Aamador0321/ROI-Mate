import { useState } from "react";
import { Layout } from "@/components/layout";
import { useCalculations, useCreateCalculation, useDeleteCalculation } from "@/hooks/use-calculations";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  Cell, PieChart, Pie 
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import { 
  DollarSign, TrendingUp, TrendingDown, Target, Trash2, 
  PlusCircle, RefreshCw, Save 
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { type InsertCalculation } from "@shared/schema";

// Schema for the form
const formSchema = z.object({
  campaignName: z.string().min(1, "Campaign name is required"),
  cost: z.coerce.number().min(0, "Cost must be positive"),
  revenue: z.coerce.number().min(0, "Revenue must be positive"),
  currency: z.string().default("USD"),
});

type FormValues = z.infer<typeof formSchema>;

export default function Dashboard() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'create' | 'history'>('create');
  
  // Queries & Mutations
  const { data: calculations, isLoading } = useCalculations();
  const createMutation = useCreateCalculation();
  const deleteMutation = useDeleteCalculation();

  // Form handling
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      campaignName: "",
      cost: 0,
      revenue: 0,
      currency: "USD",
    },
  });

  // Watch values for real-time preview
  const watchedValues = form.watch();
  const cost = Number(watchedValues.cost) || 0;
  const revenue = Number(watchedValues.revenue) || 0;
  const profit = revenue - cost;
  const roi = cost > 0 ? (profit / cost) * 100 : 0;
  const isPositive = roi >= 0;

  // Handlers
  const onSubmit = async (data: FormValues) => {
    try {
      await createMutation.mutateAsync({
        ...data,
        roiPercentage: roi, // Use calculated ROI
      });
      toast({
        title: "Success",
        description: "Campaign saved successfully!",
      });
      form.reset({
        campaignName: "",
        cost: 0,
        revenue: 0,
        currency: "USD",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save calculation.",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
      toast({
        title: "Deleted",
        description: "Calculation removed from history.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete.",
        variant: "destructive",
      });
    }
  };

  // Stats Calculation
  const totalCampaigns = calculations?.length || 0;
  const avgRoi = calculations?.length 
    ? calculations.reduce((acc, curr) => acc + Number(curr.roiPercentage), 0) / calculations.length 
    : 0;
  const totalRevenue = calculations?.reduce((acc, curr) => acc + Number(curr.revenue), 0) || 0;

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };
  
  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1 }
  };

  const chartData = [
    { name: 'Cost', amount: cost, fill: '#ef4444' }, // red-500
    { name: 'Revenue', amount: revenue, fill: '#22c55e' }, // green-500
    { name: 'Profit', amount: Math.max(0, profit), fill: '#3b82f6' }, // blue-500
  ];

  return (
    <Layout>
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-8"
      >
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl text-foreground mb-2">Marketing ROI</h1>
            <p className="text-muted-foreground">Calculate, track, and optimize your campaign performance.</p>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setActiveTab('create')}
              className={cn(
                "px-4 py-2 rounded-lg font-medium transition-all text-sm",
                activeTab === 'create' 
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25" 
                  : "bg-background border border-border text-muted-foreground hover:text-foreground"
              )}
            >
              Calculator
            </button>
            <button 
              onClick={() => setActiveTab('history')}
              className={cn(
                "px-4 py-2 rounded-lg font-medium transition-all text-sm",
                activeTab === 'history' 
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25" 
                  : "bg-background border border-border text-muted-foreground hover:text-foreground"
              )}
            >
              History
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatsCard 
            title="Total Campaigns" 
            value={totalCampaigns.toString()} 
            icon={Target} 
            trend="+12%" 
            color="text-blue-500"
            bg="bg-blue-500/10"
          />
          <StatsCard 
            title="Avg. ROI" 
            value={`${avgRoi.toFixed(1)}%`} 
            icon={TrendingUp} 
            trend={avgRoi > 0 ? "Positive" : "Negative"} 
            isPositive={avgRoi >= 0}
            color="text-emerald-500"
            bg="bg-emerald-500/10"
          />
          <StatsCard 
            title="Total Revenue" 
            value={`$${totalRevenue.toLocaleString()}`} 
            icon={DollarSign} 
            trend="Lifetime"
            color="text-violet-500"
            bg="bg-violet-500/10"
          />
        </div>

        {activeTab === 'create' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Calculator Form */}
            <motion.div variants={itemVariants} className="lg:col-span-5 space-y-6">
              <div className="bg-card rounded-2xl p-6 md:p-8 shadow-sm border border-border">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold">New Calculation</h2>
                  <div className="p-2 bg-primary/10 rounded-full text-primary">
                    <PlusCircle className="w-5 h-5" />
                  </div>
                </div>

                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-muted-foreground">Campaign Name</label>
                    <input 
                      {...form.register("campaignName")}
                      placeholder="e.g. Q4 Social Ads"
                      className="input-modern"
                    />
                    {form.formState.errors.campaignName && (
                      <p className="text-xs text-red-500">{form.formState.errors.campaignName.message}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-muted-foreground">Total Cost</label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <input 
                          type="number"
                          {...form.register("cost")}
                          className="input-modern pl-9"
                          placeholder="0.00"
                        />
                      </div>
                      {form.formState.errors.cost && (
                        <p className="text-xs text-red-500">{form.formState.errors.cost.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-muted-foreground">Total Revenue</label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <input 
                          type="number"
                          {...form.register("revenue")}
                          className="input-modern pl-9"
                          placeholder="0.00"
                        />
                      </div>
                      {form.formState.errors.revenue && (
                        <p className="text-xs text-red-500">{form.formState.errors.revenue.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="pt-4">
                    <button
                      type="submit"
                      disabled={createMutation.isPending}
                      className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold bg-gradient-to-r from-primary to-primary/90 text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 active:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                    >
                      {createMutation.isPending ? (
                        <>Saving...</>
                      ) : (
                        <>
                          <Save className="w-5 h-5" />
                          Save Calculation
                        </>
                      )}
                    </button>
                    
                    <div className="mt-4 flex justify-center">
                      <button
                        type="button"
                        onClick={() => form.reset()}
                        className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Reset Form
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </motion.div>

            {/* Live Preview */}
            <motion.div variants={itemVariants} className="lg:col-span-7 space-y-6">
              <div className="bg-card rounded-2xl p-6 md:p-8 shadow-sm border border-border h-full flex flex-col">
                <h2 className="text-xl font-bold mb-6">Real-time Preview</h2>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
                  <div className="p-6 rounded-2xl bg-background border border-border relative overflow-hidden group">
                    <div className="relative z-10">
                      <p className="text-sm text-muted-foreground font-medium mb-1">Estimated ROI</p>
                      <div className="flex items-baseline gap-2">
                        <h3 className={cn(
                          "text-4xl font-display font-bold",
                          isPositive ? "text-emerald-500" : "text-red-500"
                        )}>
                          {roi.toFixed(1)}%
                        </h3>
                        {isPositive ? (
                          <TrendingUp className="w-5 h-5 text-emerald-500" />
                        ) : (
                          <TrendingDown className="w-5 h-5 text-red-500" />
                        )}
                      </div>
                    </div>
                    {/* Background blob for visual interest */}
                    <div className={cn(
                      "absolute -right-6 -bottom-6 w-32 h-32 rounded-full blur-3xl opacity-20 transition-colors duration-500",
                      isPositive ? "bg-emerald-500" : "bg-red-500"
                    )} />
                  </div>

                  <div className="p-6 rounded-2xl bg-background border border-border">
                    <p className="text-sm text-muted-foreground font-medium mb-1">Net Profit</p>
                    <h3 className={cn(
                      "text-4xl font-display font-bold",
                      profit >= 0 ? "text-foreground" : "text-red-500"
                    )}>
                      {profit < 0 ? "-" : ""}${Math.abs(profit).toLocaleString()}
                    </h3>
                  </div>
                </div>

                {/* Chart */}
                <div className="flex-1 min-h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="name" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                        dy={10}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                        tickFormatter={(value) => `$${value}`}
                      />
                      <Tooltip 
                        cursor={{ fill: 'hsl(var(--muted)/0.4)' }}
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          borderColor: 'hsl(var(--border))',
                          borderRadius: '12px',
                          boxShadow: 'var(--shadow-lg)'
                        }}
                      />
                      <Bar 
                        dataKey="amount" 
                        radius={[6, 6, 0, 0]} 
                        barSize={60}
                        animationDuration={1000}
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </motion.div>
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden"
          >
            <div className="p-6 border-b border-border flex justify-between items-center">
              <h2 className="text-xl font-bold">Calculation History</h2>
              <span className="text-sm text-muted-foreground bg-muted px-3 py-1 rounded-full">
                {calculations?.length || 0} Records
              </span>
            </div>
            
            <div className="overflow-x-auto">
              {isLoading ? (
                <div className="p-6 space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-16 w-full bg-muted/50 rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : calculations && calculations.length > 0 ? (
                <table className="w-full">
                  <thead className="bg-muted/30">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Campaign</th>
                      <th className="px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Cost</th>
                      <th className="px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Revenue</th>
                      <th className="px-6 py-4 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">ROI</th>
                      <th className="px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {calculations.map((calc) => {
                      const roi = Number(calc.roiPercentage);
                      return (
                        <tr key={calc.id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="font-medium text-foreground">{calc.campaignName}</div>
                            <div className="text-xs text-muted-foreground">
                              {new Date(calc.createdAt || "").toLocaleDateString()}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                            ${Number(calc.cost).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                            ${Number(calc.revenue).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center">
                            <span className={cn(
                              "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                              roi >= 0 
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400"
                                : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
                            )}>
                              {roi.toFixed(1)}%
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                            <button
                              onClick={() => handleDelete(calc.id)}
                              className="text-muted-foreground hover:text-red-500 transition-colors p-2 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div className="p-12 text-center text-muted-foreground">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <Calculator className="w-8 h-8 text-muted-foreground/50" />
                  </div>
                  <h3 className="text-lg font-medium text-foreground mb-1">No history yet</h3>
                  <p className="max-w-sm mx-auto">Calculations you save will appear here for future reference.</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </motion.div>
    </Layout>
  );
}

function StatsCard({ 
  title, 
  value, 
  icon: Icon, 
  trend, 
  isPositive,
  color,
  bg
}: { 
  title: string; 
  value: string; 
  icon: any; 
  trend?: string; 
  isPositive?: boolean;
  color: string;
  bg: string;
}) {
  return (
    <div className="bg-card rounded-2xl p-6 shadow-sm border border-border hover:shadow-md transition-shadow duration-300">
      <div className="flex justify-between items-start mb-4">
        <div className={cn("p-3 rounded-xl", bg, color)}>
          <Icon className="w-6 h-6" />
        </div>
        {trend && (
          <span className={cn(
            "text-xs font-medium px-2 py-1 rounded-full",
            isPositive === undefined 
              ? "bg-muted text-muted-foreground" 
              : isPositive 
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" 
                : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
          )}>
            {trend}
          </span>
        )}
      </div>
      <div>
        <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
        <h3 className="text-2xl font-display font-bold text-foreground">{value}</h3>
      </div>
    </div>
  );
}
