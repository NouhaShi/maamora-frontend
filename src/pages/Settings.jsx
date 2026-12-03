
import { useState } from "react";
import * as XLSX from "xlsx";
import {
  Settings as SettingsIcon,
  UserRound,
  ShieldCheck,
  Monitor,
  Database,
  Camera,
  Trash2,
  LockKeyhole,
  Eye,
  EyeOff,
  KeyRound,
  Check,
  Users,
  Bell,
  FileSpreadsheet,
  FileText,
  Download,
  History,
} from "lucide-react";
const API = "http://localhost:8000/api";

function Settings() {
  const [activeTab, setActiveTab] = useState("profile");
  const [fullName, setFullName] = useState("Admin");
  const [email, setEmail] = useState("admin@maamora.com");
  const [photo, setPhoto] = useState(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordMessageType, setPasswordMessageType] = useState("");

const handleUpdatePassword = async () => {
    setPasswordMessage("");
    setPasswordMessageType("");

    if (!currentPassword || !newPassword || !confirmPassword) {
        setPasswordMessage("Please fill in all password fields.");
        setPasswordMessageType("error");
        return;
    }

    if (!hasMinLength || !hasUppercase || !hasNumber) {
        setPasswordMessage("Your new password does not meet the requirements.");
        setPasswordMessageType("error");
        return;
    }

    if (newPassword !== confirmPassword) {
        setPasswordMessage("New password and confirmation do not match.");
        setPasswordMessageType("error");
        return;
    }

    try {
        const csrfResponse = await fetch(
            "http://localhost:8000/sanctum/csrf-cookie",
            {
                method: "GET",
                credentials: "include",
                headers: {
                    Accept: "application/json",
                },
            }
        );

        if (!csrfResponse.ok) {
            throw new Error("Unable to initialize secure request.");
        }

        const xsrfCookie = document.cookie
            .split("; ")
            .find((cookie) => cookie.startsWith("XSRF-TOKEN="));

        if (!xsrfCookie) {
            throw new Error("CSRF token not found.");
        }

        const xsrfToken = decodeURIComponent(
            xsrfCookie.substring("XSRF-TOKEN=".length)
        );

        const response = await fetch(`${API}/change-password`, {
            method: "PUT",
            credentials: "include",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                "X-XSRF-TOKEN": xsrfToken,
            },
            body: JSON.stringify({
                current_password: currentPassword,
                new_password: newPassword,
                new_password_confirmation: confirmPassword,
            }),
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Unable to update password."
            );
        }

        setPasswordMessage("Password updated successfully!");
        setPasswordMessageType("success");

        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");

    } catch (error) {
        setPasswordMessage(error.message);
        setPasswordMessageType("error");
    }
};


  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  // Password requirements
  const hasMinLength = newPassword.length >= 8;
  const hasUppercase = /[A-Z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  // Data Management
  const [recentExports, setRecentExports] = useState([]);
  const [isExporting, setIsExporting] = useState(false);

  const tabs = [
    {
      id: "profile",
      title: "Profile Settings",
      description: "Update your personal information",
      icon: UserRound,
    },
    {
      id: "security",
      title: "Security",
      description: "Change your password",
      icon: ShieldCheck,
    },
    {
      id: "data",
      title: "Data Management",
      description: "Export application data",
      icon: Database,
    },
  ];

 const handlePhotoChange = (event) => {
  const file = event.target.files[0];

  if (file) {
    setPhoto(URL.createObjectURL(file));
  }

  event.target.value = "";
};
const handleRemovePhoto = () => {
  setPhoto(null);
};
  const handleSave = () => {
    alert("Profile changes saved successfully!");
  };

  const handleCancel = () => {
    setFullName("Admin");
    setEmail("admin@maamora.com");
    setPhoto(null);
    
  };

  // Fetch all pages from the Laravel API
  const fetchAllData = async (endpoint) => {
    let allData = [];
    let page = 1;
    let lastPage = 1;

    do {
      const response = await fetch(
        `${API}${endpoint}?page=${page}&per_page=100`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch data from the server.");
      }

      const result = await response.json();

      allData = [...allData, ...result.data];
      lastPage = result.last_page;
      page++;
    } while (page <= lastPage);

    return allData;
  };

  // Export data as Excel or CSV
  const handleExport = async (type, format) => {
    try {
      setIsExporting(true);

      const endpoint =
        type === "Groups" ? "/groups" : "/participants";

      const data = await fetchAllData(endpoint);

      if (data.length === 0) {
        alert(`No ${type.toLowerCase()} data available to export.`);
        return;
      }

      const exportData =
  type === "Participants"
    ? data.map(({ group, ...participant }) => ({
        ...participant,
        group_name: group?.name || "",
      }))
    : data;

const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(workbook, worksheet, type);

      const extension = format === "Excel" ? "xlsx" : "csv";
      const fileName = `${type.toLowerCase()}_${new Date()
        .toISOString()
        .slice(0, 10)}.${extension}`;

      XLSX.writeFile(
  workbook,
  fileName,
  format === "CSV"
    ? { bookType: "csv", FS: ";" }
    : {}
);

      const exportRecord = {
        id: Date.now(),
        fileName,
        type,
        format,
        date: new Date().toLocaleString(),
        data,
      };

      setRecentExports((previous) => [
        exportRecord,
        ...previous,
      ]);
    } catch (error) {
      console.error("Export error:", error);
      alert("Unable to export data. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };


  return (
    <main className="content settings-page">
      <div className="settings-page-header">
        <SettingsIcon size={34} />
        <div>
          <h1>Settings</h1>
          <p>Manage your account and application preferences.</p>
        </div>
      </div>

      <div className="settings-layout">
        <aside className="settings-sidebar">
          {tabs.map((tab) => {
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                className={`settings-tab ${
                  activeTab === tab.id ? "active" : ""
                }`}
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon size={25} />
                <div>
                  <strong>{tab.title}</strong>
                  <span>{tab.description}</span>
                </div>
              </button>
            );
          })}
        </aside>

        <section className="settings-content">
          {activeTab === "profile" && (
            <>
              <div className="settings-section-header">
                <UserRound size={32} />
                <div>
                  <h2>Profile Settings</h2>
                  <p>Update your personal information</p>
                </div>
              </div>

              <div className="profile-photo-section">
                <div className="profile-photo">
                  {photo ? (
                    <img src={photo} alt="Profile" />
                  ) : (
                    <UserRound size={65} />
                  )}
                  <label htmlFor="profile-photo-input">
                    <Camera size={17} />
                  </label>
                </div>

              <div className="photo-upload">
  <div className="photo-buttons">
    <label htmlFor="profile-photo-input">
      <Camera size={16} />
      Change Photo
    </label>

    {photo && (
      <button
        type="button"
        className="remove-photo"
        onClick={handleRemovePhoto}
      >
        <Trash2 size={16} />
        Remove Photo
      </button>
    )}
  </div>

  <input
    id="profile-photo-input"
    type="file"
    accept="image/png, image/jpeg"
    onChange={handlePhotoChange}
    hidden
  />

  <span>JPG, PNG (Max 2 MB)</span>
</div>
              </div>

              <div className="profile-form">
                <div className="settings-field">
                  <label>Full Name <span>*</span></label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>

                <div className="settings-field">
                  <label>Email Address <span>*</span></label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="settings-actions">
                <button className="settings-cancel" onClick={handleCancel}>
                  Cancel
                </button>
                <button className="settings-save" onClick={handleSave}>
                  Save Changes
                </button>
              </div>
            </>
          )}

         
{activeTab === "security" && (
  <>
    <div className="settings-section-header">
      <ShieldCheck size={32} />
      <div>
        <h2>Security</h2>
        <p>Change your password.</p>
      </div>
    </div>

    <div className="security-content">
      <div className="security-form">
        <h3>Change Password</h3>

        <div className="security-field">
          <label>Current Password <span>*</span></label>
          <div className="password-input">
            <LockKeyhole size={17} />
            <input
              type={showCurrentPassword ? "text" : "password"}
              placeholder="Enter your current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowCurrentPassword(!showCurrentPassword)}
            >
              {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <div className="security-field">
          <label>New Password <span>*</span></label>
          <div className="password-input">
            <LockKeyhole size={17} />
            <input
              type={showNewPassword ? "text" : "password"}
              placeholder="Enter a new password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowNewPassword(!showNewPassword)}
            >
              {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <div className="security-field">
          <label>Confirm New Password <span>*</span></label>
          <div className="password-input">
            <LockKeyhole size={17} />
            <input
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm your new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

       <div className="password-action-row">
    <button
        className="settings-save update-password-btn"
        onClick={handleUpdatePassword}
    >
        <KeyRound size={17} />
        Update Password
    </button>

    {passwordMessage && (
        <div className={`password-message ${passwordMessageType}`}>
            {passwordMessage}
        </div>
    )}
</div>
</div>
       
      <div className="password-requirements">
        <LockKeyhole size={38} />
        <h3>Password Requirements</h3>

        <p className={hasMinLength ? "requirement-valid" : ""}>
          <Check size={16} />
          At least 8 characters
        </p>

        <p className={hasUppercase ? "requirement-valid" : ""}>
          <Check size={16} />
          Include an uppercase letter (A–Z)
        </p>

        <p className={hasNumber ? "requirement-valid" : ""}>
          <Check size={16} />
          Include a number (0–9)
        </p>
      </div>
    </div>
  </>
)}


{activeTab === "data" && (
  <>
    <div className="settings-section-header">
      <Database size={32} />
      <div>
        <h2>Data Management</h2>
        <p>Export and download your application data.</p>
      </div>
    </div>

    <div className="data-management-content">

      <h3 className="export-title">Export Data</h3>

      <div className="export-options">

        {/* Groups */}
        <div className="export-card">
          <div className="export-icon">
            <Users size={25} />
          </div>

          <h3>Groups</h3>
          <p>
            Export the list of all groups with their details
            (capacity, participants, status, ...).
          </p>

          <div className="export-buttons">
  <button
    onClick={() => handleExport("Groups", "Excel")}
    disabled={isExporting}
  >
    <FileSpreadsheet size={16} />
    Export Excel
  </button>

  <button
    onClick={() => handleExport("Groups", "CSV")}
    disabled={isExporting}
  >
    <FileText size={16} />
    Export CSV
  </button>
</div>
        </div>

        {/* Participants */}
        <div className="export-card">
          <div className="export-icon">
            <UserRound size={25} />
          </div>

          <h3>Participants</h3>
          <p>
            Export the list of all participants
            (group, email, phone, ...).
          </p>

          <div className="export-buttons">
  <button
    onClick={() => handleExport("Participants", "Excel")}
    disabled={isExporting}
  >
    <FileSpreadsheet size={16} />
    Export Excel
  </button>

  <button
    onClick={() => handleExport("Participants", "CSV")}
    disabled={isExporting}
  >
    <FileText size={16} />
    Export CSV
  </button>
</div>
        </div>

      </div>

      {/* Recent Exports */}
      <div className="recent-exports">

        <div className="recent-exports-header">
          <History size={23} />
          <h3>Recent Exports</h3>
        </div>

        <div className="exports-table-wrapper">
          <table className="exports-table">
            <thead>
              <tr>
                <th>File Name</th>
                <th>Data</th>
                <th>Format</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
  {recentExports.length > 0 ? (
    recentExports.map((record) => (
      <tr key={record.id}>
        <td>
          {record.format === "Excel" ? (
            <FileSpreadsheet size={17} className="excel-icon" />
          ) : (
            <FileText size={17} />
          )}
          {record.fileName}
        </td>

        <td>
          <span className="export-data-badge">
            {record.type}
          </span>
        </td>

        <td>{record.format}</td>
        <td>{record.date}</td>

        <td>
          <button
            className="download-export"
            onClick={() => {
              const exportData =
  record.type === "Participants"
    ? record.data.map(({ group, ...participant }) => ({
        ...participant,
        group_name: group?.name || "",
      }))
    : record.data;

const worksheet = XLSX.utils.json_to_sheet(exportData);
const workbook = XLSX.utils.book_new();

XLSX.utils.book_append_sheet(
  workbook,
  worksheet,
  record.type
);

XLSX.writeFile(
  workbook,
  record.fileName,
  record.format === "CSV"
    ? { bookType: "csv", FS: ";" }
    : {}
);
          
            }}
          >
            <Download size={17} />
          </button>
        </td>
      </tr>
    ))
  ) : (
    <tr>
      <td colSpan="5" className="no-exports">
        No exports yet.
      </td>
    </tr>
  )}
</tbody>
          </table>
        </div>

      </div>

    </div>
  </>
)}

        </section>
      </div>
    </main>
  );
}

export default Settings;
