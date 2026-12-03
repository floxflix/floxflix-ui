import React from "react";
import { useParams } from "react-router-dom";
import { UserForm } from "./form";

export const UsersEdit: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    return <UserForm userId={id} />;
};
