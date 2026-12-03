import { Col, Row, Table } from "antd";
import Search from "antd/es/input/Search";
import React from "react";
import { SEARCH_PLACEHOLDER } from "../../../strings";

export const MainList: React.FC<TableProps> = ({ columns, dataSource }) => {
    return (
        <div style={{ width: '100%' }}>
            <Row justify="end" style={{ marginBottom: 16 }}>
                <Col xs={24} sm={12} md={8} lg={6}>
                    <Search size="middle" placeholder={SEARCH_PLACEHOLDER} enterButton allowClear />
                </Col>
            </Row>
            <Table
                columns={columns}
                dataSource={dataSource}
                scroll={{ x: 'max-content' }}
            />
        </div>
    )
}