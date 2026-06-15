import React, { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import InventoryAPI from "../api/inventoryApi";

function Sparkline({ data = [] }) {
  const points = data.map((v, i) => `${(i / (data.length - 1 || 1)) * 100},${100 - v}`).join(" ");
  return (
    <svg className="w-full h-16" viewBox="0 0 100 100" preserveAspectRatio="none">
      <polyline fill="none" stroke="#2563EB" strokeWidth="2" points={points} />
    </svg>
  );
}

function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [items, setItems] = useState([]);
  const [locations, setLocations] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const pendingItems = items;
  const pendingLocations = locations;
  const pendingInventory = inventory;

  useEffect(() => { fetchData(); }, []);

  const tryEndpoints = async (paths) => {
    let lastError;
    for (const path of paths) {
      try {
        const response = await InventoryAPI.get(path);
        return response;
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError || new Error("No available endpoint");
  };

  const fetchPending = async (paths, genericPath) => {
    try {
      const response = await tryEndpoints(paths);
      return response.data || [];
    } catch (error) {
      const genericRes = await InventoryAPI.get(genericPath);
      return (genericRes.data || []).filter(item => item.status === "PENDING");
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [usersRes, itemsRes, locationsRes, inventoryRes] = await Promise.all([
        InventoryAPI.get("/users/"),
        fetchPending([
          "/requests/items/pending",
          "/items/pending",
          "/items?status=PENDING",
          "/items?status=pending"
        ], "/items"),
        fetchPending([
          "/requests/locations/pending",
          "/locations/pending",
          "/locations?status=PENDING",
          "/locations?status=pending"
        ], "/locations"),
        fetchPending([
          "/requests/inventory/pending",
          "/inventory/pending",
          "/inventory?status=PENDING",
          "/inventory?status=pending"
        ], "/inventory")
      ]);

      setUsers(usersRes.data || []);
      setItems(itemsRes || []);
      setLocations(locationsRes || []);
      setInventory(inventoryRes || []);
    } catch (e) {
      console.error("Dashboard Error:", e);
      setError("Unable to load admin data. Check your API endpoints or backend service.");
      setUsers([]);
      setItems([]);
      setLocations([]);
      setInventory([]);
    } finally {
      setLoading(false);
    }
  };

  const recentActivity = inventory.slice(-8).reverse();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Sidebar />

      <main className="ml-64 p-8">
        <section className="rounded-[32px] border border-slate-800/80 bg-slate-900/95 p-8 shadow-2xl shadow-slate-950/40 mb-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm uppercase tracking-[0.2em] text-cyan-300/80">Admin dashboard</p>
              <h1 className="mt-4 text-4xl font-bold tracking-tight text-white">Control center for inventory operations</h1>
              <p className="mt-3 text-slate-400">Track pending submissions, manage users, and monitor stock trends from one elegant, enterprise-grade dashboard.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 lg:w-[420px]">
              <div className="rounded-3xl border border-slate-800/80 bg-slate-950/90 p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Users</p>
                <p className="mt-4 text-4xl font-semibold text-cyan-300">{loading ? "—" : users.length}</p>
              </div>
              <div className="rounded-3xl border border-slate-800/80 bg-slate-950/90 p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Items</p>
                <p className="mt-4 text-4xl font-semibold text-emerald-300">{loading ? "—" : items.length}</p>
              </div>
              <div className="rounded-3xl border border-slate-800/80 bg-slate-950/90 p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Locations</p>
                <p className="mt-4 text-4xl font-semibold text-violet-300">{loading ? "—" : locations.length}</p>
              </div>
            </div>
          </div>
        </section>

        {error && (
          <div className="mb-6 rounded-3xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</div>
        )}



        <section className="grid gap-6 lg:grid-cols-[1.8fr_1fr] mb-8">
          <div className="space-y-6">
            <div className="rounded-[28px] border border-slate-800/80 bg-slate-900/95 p-6 shadow-xl">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-2xl font-semibold text-white">Pending Submissions</h2>
                  <p className="mt-1 text-slate-400">This view summarizes pending records without approve/reject actions.</p>
                </div>
                <span className="inline-flex items-center rounded-full bg-slate-800 px-4 py-2 text-sm text-slate-300">Read-only mode</span>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-3xl border border-slate-800/80 bg-slate-950/95 p-5">
                  <p className="text-sm text-slate-400">Pending items</p>
                  <p className="mt-3 text-3xl font-semibold text-cyan-300">{pendingItems.length}</p>
                </div>
                <div className="rounded-3xl border border-slate-800/80 bg-slate-950/95 p-5">
                  <p className="text-sm text-slate-400">Pending locations</p>
                  <p className="mt-3 text-3xl font-semibold text-violet-300">{pendingLocations.length}</p>
                </div>
                <div className="rounded-3xl border border-slate-800/80 bg-slate-950/95 p-5">
                  <p className="text-sm text-slate-400">Pending stock requests</p>
                  <p className="mt-3 text-3xl font-semibold text-amber-300">{pendingInventory.length}</p>
                </div>
              </div>

              <div className="mt-8 rounded-[28px] border border-slate-800/80 bg-slate-950/95 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">Latest Pending Records</h3>
                  <span className="text-sm text-slate-500">{pendingItems.length + pendingLocations.length + pendingInventory.length} total</span>
                </div>
                <p className="text-sm text-slate-500">Records are displayed for visibility only. Approve/reject controls have been removed.</p>
              </div>
            </div>
          </div>

          <aside className="space-y-6">
            <div className="rounded-[28px] border border-slate-800/80 bg-slate-900/95 p-6 shadow-xl">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-white">Users</h3>
                  <p className="text-sm text-slate-400">Browse accounts and inspect profiles.</p>
                </div>
                <span className="text-sm text-slate-500">{users.length}</span>
              </div>

              <div className="mt-5 space-y-3 max-h-[52vh] overflow-auto">
                {users.filter(u => u.fullName?.toLowerCase().includes(query.toLowerCase()) || u.email?.toLowerCase().includes(query.toLowerCase())).map(u => (
                  <button key={u.id} onClick={() => setSelectedUser(u)} className={`w-full rounded-3xl border p-4 text-left transition ${selectedUser?.id === u.id ? 'border-cyan-400 bg-slate-800 text-white' : 'border-slate-800/70 bg-slate-950/90 text-slate-300 hover:border-cyan-400 hover:bg-slate-900'}`}>
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-600 text-base font-semibold text-slate-950">{u.fullName?.charAt(0)}</div>
                      <div className="flex-1">
                        <div className="font-semibold">{u.fullName}</div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </div>
                      <div className="text-xs text-slate-400">{u.role?.roleName || 'User'}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-[28px] border border-slate-800/80 bg-slate-900/95 p-6 shadow-xl">
              <h3 className="text-lg font-semibold text-white">Activity Snapshot</h3>
              <div className="mt-5 space-y-4">
                {inventory.slice().reverse().slice(0, 4).map((record) => (
                  <div key={record.id} className="rounded-3xl border border-slate-800/80 bg-slate-950/90 p-4">
                    <p className="text-sm text-slate-400">{record.item?.name || 'Unknown item'}</p>
                    <p className="mt-2 text-sm text-slate-300">{record.user?.fullName || record.user?.email || 'Unknown user'}</p>
                    <p className="mt-2 text-xs text-slate-500">{new Date(record.updatedAt || record.createdAt || Date.now()).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-[28px] border border-slate-800/80 bg-slate-900/95 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Inventory Analytics</h3>
              <span className="text-sm text-slate-500">Last 30 days</span>
            </div>
            <Sparkline data={[20, 28, 45, 37, 58, 68, 62, 81, 74, 90, 84]} />
          </div>

          <div className="rounded-[28px] border border-slate-800/80 bg-slate-900/95 p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-white mb-4">Latest Activity</h3>
            <div className="space-y-3">
              {inventory.slice().reverse().slice(0, 6).map((inv) => (
                <div key={inv.id} className="rounded-3xl border border-slate-800/80 bg-slate-950/90 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-slate-100">{inv.item?.name || 'Item'}</p>
                      <p className="text-sm text-slate-500">{inv.location?.locationName || 'Location'}</p>
                    </div>
                    <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300">{inv.stock}</span>
                  </div>
                  <p className="mt-3 text-xs text-slate-500">{inv.user?.fullName || inv.user?.email || 'Unknown user'}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;
