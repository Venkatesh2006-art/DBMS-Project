import { useContext, useEffect, useState } from "react";
import { Package, AlertTriangle, Warehouse } from "lucide-react";
import InventoryAPI from "../api/inventoryApi";
import { AuthContext } from "../context/AuthContext";

function SummaryCards() {
  const { user: authUser } = useContext(AuthContext);
  const user = authUser || JSON.parse(localStorage.getItem("user")) || {};
  const userId = String(user?.id ?? user?.userId ?? "");
  const [stats, setStats] = useState({
    totalItems: 0,
    lowStock: 0,
    totalLocations: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userId) {
      fetchStatistics();
    }
  }, [userId]);

  const fetchStatistics = async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    const normalizedUserId = String(userId);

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

    const fetchRecordList = async (paths) => {
      const response = await tryEndpoints(paths);
      return response.data || [];
    };

    const itemFilter = (item) => String(item.user?.id ?? item.userId ?? item.user?.userId ?? "") === normalizedUserId;
    const locationFilter = (location) => String(location.user?.id ?? location.userId ?? location.user?.userId ?? "") === normalizedUserId;
    const inventoryFilter = (record) => String(record.user?.id ?? record.userId ?? record.user?.userId ?? "") === normalizedUserId;

    const fetchByUser = async () => {
      const itemsRes = await fetchRecordList([
        `/items/user/${userId}`,
        `/items/userId/${userId}`,
        `/items?userId=${userId}`,
        `/items?user_id=${userId}`,
        `/items?user=${userId}`,
        "/items"
      ]);
      const locationsRes = await fetchRecordList([
        `/locations/user/${userId}`,
        `/locations/userId/${userId}`,
        `/locations?userId=${userId}`,
        `/locations?user_id=${userId}`,
        `/locations?user=${userId}`,
        "/locations"
      ]);
      const inventoryRes = await fetchRecordList([
        `/inventory/user/${userId}`,
        `/inventory/userId/${userId}`,
        `/inventory?userId=${userId}`,
        `/inventory?user_id=${userId}`,
        `/inventory?user=${userId}`,
        "/inventory"
      ]);

      return {
        items: itemsRes.filter(itemFilter),
        locations: locationsRes.filter(locationFilter),
        inventory: inventoryRes.filter(inventoryFilter),
      };
    };

    try {
      setLoading(true);
      let fetched;

      try {
        fetched = await fetchByUser();
      } catch (error) {
        console.warn("User-specific summary endpoints failed, falling back to generic fetch:", error);
        fetched = await fetchAllAndFilter();
      }

      const lowStockCount = (fetched.inventory || []).filter(
        (record) => Number(record.stock) <= Number(record.minimumStock)
      ).length;

      setStats({
        totalItems: (fetched.items || []).length,
        lowStock: lowStockCount,
        totalLocations: (fetched.locations || []).length
      });
    } catch (error) {
      console.error("Error fetching statistics:", error);
    } finally {
      setLoading(false);
    }
  };

  const cards = [
    {
      title: "Total Items",
      value: stats.totalItems,
      icon: <Package size={35} />,
      color: "from-blue-600 to-blue-500",
      textColor: "text-blue-100"
    },
    {
      title: "Low Stock",
      value: stats.lowStock,
      icon: <AlertTriangle size={35} />,
      color: "from-red-600 to-red-500",
      textColor: "text-red-100"
    },
    {
      title: "Locations",
      value: stats.totalLocations,
      icon: <Warehouse size={35} />,
      color: "from-green-600 to-green-500",
      textColor: "text-green-100"
    }
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-slate-800/50 rounded-2xl p-6 h-24 animate-pulse"></div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {cards.map((card, index) => (
        <div
          key={index}
          className={`bg-gradient-to-br ${card.color} text-white rounded-2xl p-6 shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-105 flex justify-between items-center border border-white/10`}
        >
          <div>
            <h2 className="text-lg font-semibold opacity-90">{card.title}</h2>
            <p className={`text-4xl font-bold mt-2 ${card.textColor}`}>{card.value}</p>
          </div>
          <div className="opacity-70">{card.icon}</div>
        </div>
      ))}
    </div>
  );
}

export default SummaryCards;
