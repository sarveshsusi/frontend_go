import usePageTitle from "../components/hooks/usePageTitle";
import CreateUserCard from "../components/Users/CreateUserCard";
import UsersTable from "../components/Users/UsersTable";

export default function AdminUsers() {
   usePageTitle("Admin Users • Vsmart");
  return (
    <div className="min-h-screen bg-gray-50 px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8 pb-24 lg:pb-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 sm:mb-8">
        </div>

        <div className="space-y-4 sm:space-y-6">
          <CreateUserCard />
          <UsersTable />
        </div>
      </div>
    </div>
  );
}


