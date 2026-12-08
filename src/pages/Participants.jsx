import { useEffect, useState } from "react";
import {
  UsersRound,
  UserRound,
  TriangleAlert,
  CircleCheck,
  Mail,
  Phone,
  ChevronDown
} from "lucide-react";
import "../App.css";

const API = "http://localhost:8000/api";
const PARTICIPANTS_PER_PAGE = 10;

const getVisiblePages = (current, total) => {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, 4, "...", total];
  if (current >= total - 2) return [1, "...", total - 3, total - 2, total - 1, total];
  return [1, "...", current - 1, current, current + 1, "...", total];
};

const formatPhoneNumber = (phone) => {
  if (!phone) return "—";
  let number = String(phone).replace(/\D/g, "");
  if (number.startsWith("0")) {
    number = "212" + number.substring(1);
  } else if (!number.startsWith("212")) {
    number = "212" + number;
  }
  if (number.length === 12) {
    return `+212 ${number[3]} ${number.slice(4, 6)} ${number.slice(6, 8)} ${number.slice(8, 10)} ${number.slice(10, 12)}`;
  }
  return `+${number}`;
};

function Participants() {
  // Global stats & group selector options
  const [stats, setStats] = useState({
    total_participants: 0,
    total_groups: 0,
    near_full: 0,
    completed: 0,
  });
  const [groups, setGroups] = useState([]);
  const [isGroupDropdownOpen, setIsGroupDropdownOpen] = useState(false);
  const [selectedGroupName, setSelectedGroupName] = useState("");
  const [groupSearch, setGroupSearch] = useState("");
  const [debouncedGroupSearch, setDebouncedGroupSearch] = useState("");
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [groupsPage, setGroupsPage] = useState(1);
  const [groupsLastPage, setGroupsLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Selected group & paginated participants
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [participantsPagination, setParticipantsPagination] = useState({
    data: [],
    current_page: 1,
    last_page: 1,
    total: 0,
    from: 0,
    to: 0,
  });
  const [participantsLoading, setParticipantsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  // 1. Load only lightweight stats and groups list on mount (no participants fetched yet)
  useEffect(() => {
    const controller = new AbortController();

    const fetchInitialData = async () => {
      try {
        setLoading(true);
        setError("");

       const dashboardRes = await fetch(
         `${API}/dashboard?groups_only=1`,
          {
            credentials: "include",
            signal: controller.signal
          }
        );
       if (!dashboardRes.ok) {
         throw new Error("Unable to load participants data.");
       }

        const dashboardData = await dashboardRes.json();
        

        setStats({
          total_participants: dashboardData.total_participants || 0,
          total_groups: dashboardData.total_groups || 0,
          near_full: dashboardData.almost_complete_groups_count || 0,
          completed: dashboardData.completed_groups_count || 0,
        });

      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchInitialData();
    return () => controller.abort();
  }, []);
  // Refresh participants and statistics every 30 seconds
useEffect(() => {
  const interval = setInterval(() => {
    setRefreshKey((prev) => prev + 1);
  }, 30000);

  return () => clearInterval(interval);
}, []);
  // Debounce group search
useEffect(() => {
  const timeoutId = setTimeout(() => {
    setDebouncedGroupSearch(groupSearch);
    setGroupsPage(1);
  }, 400);

  return () => clearTimeout(timeoutId);
}, [groupSearch]);
// Fetch groups with server-side search and pagination
useEffect(() => {
  const controller = new AbortController();

  const fetchGroups = async () => {
    try {
      setGroupsLoading(true);

      const params = new URLSearchParams({
        page: groupsPage.toString(),
        per_page: "10",
        search: debouncedGroupSearch,
      });

     const response = await fetch(
    `${API}/groups?${params.toString()}`,
    {
        credentials: "include",
        headers: {
            Accept: "application/json",
        },
        signal: controller.signal,
    }
);

      if (!response.ok) {
        throw new Error("Unable to load groups.");
      }

      const data = await response.json();

      setGroups(data.data || []);
      setGroupsLastPage(data.last_page || 1);

    } catch (err) {
      if (err.name !== "AbortError") {
        console.error("Groups loading error:", err);
      }
    } finally {
      if (!controller.signal.aborted) {
        setGroupsLoading(false);
      }
    }
  };

  fetchGroups();

  return () => controller.abort();
}, [groupsPage, debouncedGroupSearch]);

  // 2. Fetch paginated participants ONLY when a group is selected or page changes
  useEffect(() => {
    if (!selectedGroupId) return;

    const controller = new AbortController();
    setParticipantsLoading(true);

    const params = new URLSearchParams({
      page: String(currentPage),
      per_page: String(PARTICIPANTS_PER_PAGE),
    });
    

    fetch(`${API}/groups/${selectedGroupId}/participants?${params.toString()}`, {
      credentials: "include",
      signal: controller.signal,
    })

    
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load group participants.");
        return res.json();
      })
      .then((data) => {
        if (data && Array.isArray(data.data)) {
          setParticipantsPagination(data);
        } else {
          const list = Array.isArray(data) ? data : [];
          setParticipantsPagination({
            data: list,
            current_page: 1,
            last_page: 1,
            total: list.length,
            from: list.length > 0 ? 1 : 0,
            to: list.length,
          });
        }
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          console.error("Group participants error:", err);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setParticipantsLoading(false);
        }
      });

    return () => controller.abort();
  }, [selectedGroupId, currentPage, refreshKey]);
  useEffect(() => {
  if (refreshKey === 0) return;

  const controller = new AbortController();

  const refreshStats = async () => {
    try {
      const response = await fetch(
        `${API}/dashboard?groups_only=1`,
        {
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
          signal: controller.signal,
        }
      );

      if (!response.ok) return;

      const data = await response.json();

      setStats({
        total_participants: data.total_participants || 0,
        total_groups: data.total_groups || 0,
        near_full: data.almost_complete_groups_count || 0,
        completed: data.completed_groups_count || 0,
      });
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Stats refresh error:", error);
      }
    }
  };

  refreshStats();

  return () => controller.abort();
}, [refreshKey]);

  const selectedGroup = groups.find((group) => String(group.id) === selectedGroupId);
  const groupParticipants = participantsPagination.data || [];
  const totalPages = participantsPagination.last_page || 1;

const handleGroupChange = (e) => {
  const groupId = e.target.value;
  const group = groups.find(
    (item) => String(item.id) === String(groupId)
  );

  setSelectedGroupId(groupId);
  setSelectedGroupName(group?.name || "");
  setCurrentPage(1);
};
  return (
  <div className="content participants-page">

    {loading ? (
      <div className="page-loading">
        <div className="loading-spinner"></div>
        <p>Loading participants...</p>
      </div>
    ) : error ? (
      <p>{error}</p>
    ) : (
      <>
        <div className="page-title">
          <h1>Participants</h1>
          <p>View participants organized by group.</p>
        </div>

        
          {/* Participants overview cards */}
          <div className="groups-stats-grid">
            <div className="participant-stat-card">
              <div className="stat-icon blue">
               <UserRound size={28} />
              </div>
              <div>
                <h2>{stats.total_participants}</h2>
                <p>Total Participants</p>
              </div>
            </div>

            <div className="stat-card orange">
             <div className="stat-icon orange">
              <UsersRound size={28} />
              </div>
              <div>
                <h2>{stats.total_groups}</h2>
                <p>Total Groups</p>
              </div>
            </div>

            <div className="stat-card yellow">
              <div className="stat-icon">
                <TriangleAlert size={28} />
             </div>
              <div>
                <strong>{stats.near_full}</strong>
                <h3>Almost Complete Groups</h3>
                <p>Groups at 80% or more</p>
              </div>
            </div>

            <div className="stat-card red">
              <div className="stat-icon">
                <CircleCheck size={28} />
                </div>
              <div>
                <strong>{stats.completed}</strong>
                <h3>Completed Groups</h3>
                <p>Groups at 100% capacity</p>
              </div>
            </div>
          </div>

          {/* Participants by Group */}
          <section className="panel participants-panel">
            <div className="panel-header">
              <div className="section-title">
              <h2>Participants by Group</h2>
              </div>
            </div>

            <div className="participants-group-selector">
              <label htmlFor="select-group">Select a Group</label>

              <div className="custom-group-dropdown">
  <button
    type="button"
    className="group-dropdown-trigger"
    onClick={() => setIsGroupDropdownOpen(!isGroupDropdownOpen)}
  >
    <span>
      {selectedGroupName || "Choose a group..."}
    </span>
    <ChevronDown size={18} />
  </button>

  {isGroupDropdownOpen && (
    <div className="group-dropdown-menu">
      <input
        type="text"
        placeholder="Search groups..."
        value={groupSearch}
        onChange={(e) => setGroupSearch(e.target.value)}
      />

      {groupsLoading ? (
        <p>Loading groups...</p>
      ) : groups.length > 0 ? (
        groups.map((group) => (
          <button
            type="button"
            key={group.id}
            onClick={() => {
              handleGroupChange({
                target: { value: String(group.id) },
              });
              setIsGroupDropdownOpen(false);
              setGroupSearch("");
            }}
          >
            {group.name}
          </button>
        ))
      ) : (
        <p>No groups found.</p>
      )}
    </div>
  )}
</div>
            </div>

            {!selectedGroup ? (
              <div className="participants-empty-state">
                <div className="participants-empty-icon">
                  <UsersRound size={40} strokeWidth={2} />
                </div>
                <h3>No group selected</h3>
                <p>Please select a group to view its participants.</p>
              </div>
            ) : (
              <div className="selected-group-content">
                <div className="selected-group-header">
                  <div>
                    <h3>{selectedGroup.name}</h3>
                    <p>{participantsPagination.total} Participants</p>
                  </div>
                </div>

                {participantsLoading ? (
                  <p>Loading group participants...</p>
                ) : groupParticipants.length > 0 ? (
                  <>
                    <div className="participants-table-wrapper">
                      <table className="participants-table">
                        <thead>
                          <tr>
                            <th>Participant</th>
                            <th>Contact</th>
                            <th>Group</th>
                            <th>Joined At</th>
                          </tr>
                        </thead>

                        <tbody>
                          {groupParticipants.map((participant) => (
                            <tr key={participant.id}>
                              <td className="participant-name">{participant.name}</td>

                              <td>
                                <div className="participant-contact">
                                  <div className="contact-line">
                                    <Mail size={14} />
                                    <span>{participant.email || "—"}</span>
                                  </div>

                                  <div className="contact-line">
                                    <Phone size={14} />
                                    <span>{formatPhoneNumber(participant.phone)}</span>
                                  </div>
                                </div>
                              </td>

                              <td>
                                <span className="participant-group-name">
                                  {selectedGroup.name}
                                </span>
                              </td>

                              <td>
                                {participant.created_at
                                  ? new Date(participant.created_at).toLocaleDateString("en-US", {
                                      month: "short",
                                      day: "numeric",
                                      year: "numeric",
                                    })
                                  : "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Server-side Pagination Controls */}
                    {totalPages > 1 && (
                      <div className="groups-pagination" style={{ marginTop: "16px" }}>
                        <span>
                          Showing {participantsPagination.from || 0} to{" "}
                          {participantsPagination.to || 0} of{" "}
                          {participantsPagination.total} participants
                        </span>

                        <div className="pagination-controls">
                          <button
                            type="button"
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage((p) => p - 1)}
                          >
                            ‹
                          </button>

                          {getVisiblePages(currentPage, totalPages).map((page, idx) =>
                            page === "..." ? (
                              <span key={`ellipsis-${idx}`} className="pagination-ellipsis">
                                ...
                              </span>
                            ) : (
                              <button
                                type="button"
                                key={page}
                                className={currentPage === page ? "active" : ""}
                                onClick={() => setCurrentPage(page)}
                              >
                                {page}
                              </button>
                            )
                          )}

                          <button
                            type="button"
                            disabled={currentPage === totalPages}
                            onClick={() => setCurrentPage((p) => p + 1)}
                          >
                            ›
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="empty-message">No participants in this group.</p>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default Participants;

