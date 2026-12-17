"""ORM -> JSON serializers that mirror the frontend's expected shapes exactly."""

from .deps import roles_json_load
from .models import Asset, Building, Complaint, Department, Notification, Room, User


def user_to_json(user: User, include_email: bool = True) -> dict:
    data = {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "userType": user.user_type,
        "department": user.department,
        "departmentId": user.department_id,
        "status": user.status,
        "phone": user.phone,
        "createdAt": user.created_at,
        "lastActive": user.last_active,
    }
    if not include_email:
        data.pop("email", None)
    return data


def department_to_json(dept: Department, technicians: int = 0, complaints: int = 0) -> dict:
    return {
        "id": dept.id,
        "name": dept.name,
        "code": dept.code,
        "description": dept.description,
        "technicians": technicians,
        "complaints": complaints,
        "status": dept.status,
        "createdAt": dept.created_at,
    }


def building_to_json(building: Building, rooms: int = 0, complaints: int = 0) -> dict:
    return {
        "id": building.id,
        "name": building.name,
        "code": building.code,
        "description": building.description,
        "rooms": rooms,
        "complaints": complaints,
        "status": building.status,
        "createdAt": building.created_at,
    }


def room_to_json(room: Room) -> dict:
    return {
        "id": room.id,
        "number": room.number,
        "floor": room.floor,
        "type": room.type,
        "buildingId": room.building_id,
        "building": room.building,
        "status": room.status,
    }


def asset_to_json(asset: Asset, complaint_count: int = 0) -> dict:
    return {
        "id": asset.id,
        "code": asset.code,
        "name": asset.name,
        "category": asset.category,
        "departmentId": asset.department_id,
        "department": asset.department,
        "buildingId": asset.building_id,
        "building": asset.building,
        "room": asset.room,
        "roomId": asset.room_id,
        "description": asset.description,
        "status": asset.status,
        "purchaseDate": asset.purchase_date,
        "warrantyTill": asset.warranty_till,
        "complaintCount": complaint_count,
        "createdAt": asset.created_at,
    }


def complaint_to_json(complaint: Complaint) -> dict:
    return {
        "id": complaint.id,
        "assetId": complaint.asset_id,
        "asset": complaint.asset,
        "assetCode": complaint.asset_code,
        "buildingId": complaint.building_id,
        "building": complaint.building,
        "room": complaint.room,
        "departmentId": complaint.department_id,
        "department": complaint.department,
        "category": complaint.category,
        "title": complaint.title,
        "description": complaint.description,
        "priority": complaint.priority,
        "status": complaint.status,
        "user": {
            "id": complaint.user_id,
            "name": complaint.user_name,
            "email": complaint.user_email,
            "userType": complaint.user_type,
        }
        if complaint.user_id
        else None,
        "assignedTechnician": {"id": complaint.technician_id, "name": complaint.technician_name}
        if complaint.technician_id
        else None,
        "image": complaint.image,
        "repairImage": complaint.repair_image,
        "repairNotes": complaint.repair_notes,
        "comments": [
            {"id": c.seq, "author": c.author, "role": c.role, "text": c.text, "at": c.at}
            for c in complaint.comments
        ],
        "history": [
            {"status": h.status, "at": h.at, "by": h.by, "note": h.note} for h in complaint.history
        ],
        "createdAt": complaint.created_at,
        "updatedAt": complaint.updated_at,
    }


def notification_to_json(notification: Notification) -> dict:
    return {
        "id": notification.id,
        "type": notification.type,
        "title": notification.title,
        "message": notification.message,
        "time": notification.time,
        "read": notification.read,
        "link": notification.link,
        "roles": roles_json_load(notification.roles_json),
    }
