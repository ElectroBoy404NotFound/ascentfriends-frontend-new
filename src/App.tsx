import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import AppLayout from "@/components/AppLayout";
import { AdminOnly, RequireAuth, VerifiedOnly } from "@/components/Guards";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import ForgotPassword from "@/pages/ForgotPassword";
import Dashboard from "@/pages/Dashboard";
import Subjects from "@/pages/Subjects";
import SubjectDetail from "@/pages/SubjectDetail";
import ChapterDetail from "@/pages/ChapterDetail";
import MaterialDetail from "@/pages/MaterialDetail";
import Materials from "@/pages/Materials";
import TestPapers from "@/pages/TestPapers";
import TestPaperNew from "@/pages/TestPaperNew";
import TestPaperDetail from "@/pages/TestPaperDetail";
import Canvas from "@/pages/Canvas";
import Drawings from "@/pages/Drawings";
import Messages from "@/pages/Messages";
import Activity from "@/pages/Activity";
import AdminUsers from "@/pages/AdminUsers";
import AdminContent from "@/pages/AdminContent";
import AdminAudit from "@/pages/AdminAudit";

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/activity" element={<Activity />} />
          <Route element={<VerifiedOnly />}>
            <Route path="/subjects" element={<Subjects />} />
            <Route path="/subjects/:id" element={<SubjectDetail />} />
            <Route path="/chapters/:id" element={<ChapterDetail />} />
            <Route path="/materials" element={<Materials />} />
            <Route path="/materials/:id" element={<MaterialDetail />} />
            <Route path="/test-papers" element={<TestPapers />} />
            <Route path="/test-papers/new" element={<TestPaperNew />} />
            <Route path="/test-papers/:id" element={<TestPaperDetail />} />
            <Route path="/canvas" element={<Canvas />} />
            <Route path="/canvas/:id" element={<Canvas />} />
            <Route path="/drawings" element={<Drawings />} />
            <Route path="/messages" element={<Messages />} />
          </Route>
          <Route element={<AdminOnly />}>
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/content" element={<AdminContent />} />
            <Route path="/admin/audit" element={<AdminAudit />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster richColors />
    </>
  );
}
